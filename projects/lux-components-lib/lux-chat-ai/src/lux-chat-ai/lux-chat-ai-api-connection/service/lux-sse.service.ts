import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscriber } from 'rxjs';
import { LuxSseParserState, LuxSseRequestOptions, LuxSseDto, ChatAiSseType } from '../data/lux-chat-ai-sse-data.dtos';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LuxSseService {
  private setupAbortSignal(signal: AbortSignal | undefined, abortController: AbortController) {
    if (!signal) return () => undefined;

    if (signal.aborted) {
      abortController.abort();
      return () => undefined;
    }

    const abortHandlerFunction = () => abortController.abort();
    signal.addEventListener('abort', abortHandlerFunction, { once: true });

    return () => signal.removeEventListener('abort', abortHandlerFunction);
  }

  private normalizeBody(body: BodyInit | object | null, headers: Headers): BodyInit | null {
    if (body === null) return null;

    if (
      typeof body === 'string' ||
      body instanceof Blob ||
      body instanceof FormData ||
      body instanceof URLSearchParams ||
      body instanceof ArrayBuffer
    ) {
      return body;
    }

    headers.set('Content-Type', 'application/json');
    return JSON.stringify(body);
  }

  private wasAborted(internalSignal: AbortSignal, externalSignal: AbortSignal | undefined, error: unknown): boolean {
    return internalSignal.aborted || externalSignal?.aborted === true || (error instanceof DOMException && error.name === 'AbortError');
  }

  public postStream(url: string, body: BodyInit | object | null, options: LuxSseRequestOptions = {}): Observable<LuxSseDto> {
    return new Observable<LuxSseDto>((observer) => {
      const abortController = new AbortController();
      const removeAbortListener = this.setupAbortSignal(options.signal, abortController);

      const headers = new Headers();
      headers.set('Accept', 'text/event-stream');

      const payload = this.normalizeBody(body, headers);

      fetch(url, {
        method: 'POST',
        body: payload,
        credentials: options.credentials ?? 'same-origin',
        headers,
        signal: abortController.signal
      })
        .then(async (response) => {
          await this.parseStreamData(url, observer, response);
        })
        .catch((error: unknown) => {
          if (!this.wasAborted(abortController.signal, options.signal, error)) {
            observer.error(error);
          }
        });

      return () => {
        removeAbortListener();
        abortController.abort();
      };
    });
  }

  private async parseStreamData(url: string, observer: Subscriber<LuxSseDto>, response: Response): Promise<void> {
    const contentType = response.headers.get('Content-Type')?.toLowerCase() ?? '';

    if (!response.ok) {
      const body = await response.text();
      let error: unknown = body;
      if (body && contentType.includes('json')) {
        try {
          error = JSON.parse(body);
        } catch (parseError) {
          throw new Error(`Invalid JSON in HTTP ${response.status} error response.`, { cause: parseError });
        }
      }
      throw new HttpErrorResponse({ error, status: response.status, statusText: response.statusText, url: response.url || url });
    }

    if (!contentType.includes('text/event-stream')) {
      throw new Error(
        `Expected a text/event-stream response but received "${contentType || 'unknown'}". The session may have redirected to a login page.`
      );
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('ReadableStream reader is not available for the chat stream.');
    }

    const state: LuxSseParserState = {
      buffer: '',
      eventType: '',
      dataLines: [],
      decoder: new TextDecoder('utf-8')
    };

    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        const remainder = state.decoder.decode();
        if (remainder) {
          state.buffer += remainder;
        }

        this.parseLines(state, observer, true);

        if (!observer.closed) {
          observer.complete();
        }
        return;
      }

      if (value) {
        state.buffer += state.decoder.decode(value, { stream: true });
        this.parseLines(state, observer, false);

        if (observer.closed) {
          await reader.cancel();
          return;
        }
      }
    }
  }

  private parseLines(state: LuxSseParserState, observer: Subscriber<LuxSseDto>, flush: boolean): void {
    while (true) {
      // An SSE event is terminated by a blank line.
      const boundary = /\r?\n\r?\n|\r\r/.exec(state.buffer);

      let eventLine: string;
      if (boundary) {
        eventLine = state.buffer.slice(0, boundary.index);
        state.buffer = state.buffer.slice(boundary.index + boundary[0].length);
      } else if (flush) {
        eventLine = state.buffer;
        state.buffer = '';
      } else {
        return;
      }

      eventLine = eventLine.trim();
      if (!eventLine) {
        if (!boundary) return;
        continue;
      }

      this.parseAndSendEvent(eventLine, observer);
    }
  }

  private skipWhitespaceChars(text: string, index: number): number {
    while (index < text.length) {
      const c = text.charAt(index);

      if (c.trim() === '') {
        index++;
        continue;
      }

      break;
    }

    return index;
  }

  private parseAndSendEvent(eventLine: string, observer: Subscriber<LuxSseDto>): void {
    //Keepalive message to keep this connection alive. This might happen when a mcp-tool takes more time to process and backend needs to send this so the connection does not get closed.
    if (eventLine.startsWith(':keepalive')) return;
    if (!eventLine.startsWith('event: ')) throw new Error("Event parsing must start with 'event: ' but got " + eventLine + '!');

    const nextNewLine = eventLine.indexOf('\n', 7);
    if (nextNewLine === -1) throw new Error("Event parsing must receive 'event: ...\\ndata: ...' but no newline was found");

    //trim to account for \r or other whitespaces before/after line break
    const eventType = eventLine.slice(7, nextNewLine).trim();

    const nextIndex = this.skipWhitespaceChars(eventLine, nextNewLine);

    if (!eventLine.startsWith('data: ', nextIndex))
      throw new Error("Event parsing (data) must start with 'data: ' but got " + eventLine.slice(nextIndex) + '!');

    //trim to account for \r or other whitespaces before/after line break
    const eventData = eventLine.slice(nextIndex + 6).trim();

    let eventDataObject;
    try {
      eventDataObject = JSON.parse(eventData);
    } catch (parseError) {
      throw new Error(`Invalid JSON while parsing event data ${eventData}.`, { cause: parseError });
    }

    observer.next({
      type: eventType as ChatAiSseType,
      data: eventData,
      payload: eventDataObject
    });
  }
}
