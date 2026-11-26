import { Injectable } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscriber } from 'rxjs';
import { LuxChatAiStreamEvent } from './lux-chat-ai-data.dto';

export interface LuxSseRequestOptions {
  headers?: HeadersInit;
  credentials?: RequestCredentials;
  signal?: AbortSignal;
  fetchFn?: typeof fetch;
}

interface LuxSseParserState {
  buffer: string;
  eventType: string;
  dataLines: string[];
  decoder: TextDecoder;
}

@Injectable({
  providedIn: 'root'
})
export class LuxSseService {
  public postStream(url: string, body: BodyInit | object | null, options: LuxSseRequestOptions = {}): Observable<LuxChatAiStreamEvent> {
    return new Observable<LuxChatAiStreamEvent>((observer) => {
      const abortController = new AbortController();
      const removeAbortListener = this.forwardAbort(options.signal, abortController);
      const headers = new Headers(options.headers);
      const payload = this.normalizeBody(body, headers);
      headers.set('Accept', 'text/event-stream');

      (options.fetchFn ?? fetch)(url, {
        method: 'POST',
        body: payload,
        credentials: options.credentials ?? 'same-origin',
        headers,
        signal: abortController.signal
      })
        .then(async (response) => {
          if (!response.ok) {
            const body = await response.text();
            let error: unknown = body;
            if (body && response.headers.get('Content-Type')?.toLowerCase().includes('json')) {
              try {
                error = JSON.parse(body);
              } catch (parseError) {
                throw new Error(`Invalid JSON in HTTP ${response.status} error response.`, { cause: parseError });
              }
            }
            throw new HttpErrorResponse({ error, status: response.status, statusText: response.statusText, url: response.url || url });
          }

          const contentType = response.headers.get('Content-Type') ?? '';
          if (!contentType.toLowerCase().includes('text/event-stream')) {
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
              this.consumeLines(state, observer, true);
              this.dispatchEvent(state, observer);
              if (!observer.closed) {
                observer.complete();
              }
              return;
            }

            if (value) {
              state.buffer += state.decoder.decode(value, { stream: true });
              this.consumeLines(state, observer, false);
              if (observer.closed) {
                await reader.cancel();
                return;
              }
            }
          }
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

  private normalizeBody(body: BodyInit | object | null, headers: Headers): BodyInit | null {
    if (body === null) {
      return null;
    }

    if (
      typeof body === 'string' ||
      body instanceof Blob ||
      body instanceof FormData ||
      body instanceof URLSearchParams ||
      body instanceof ArrayBuffer
    ) {
      return body;
    }

    if (ArrayBuffer.isView(body)) {
      const source = new DataView(body.buffer, body.byteOffset, body.byteLength);
      const bytes = new Uint8Array(body.byteLength);
      for (let index = 0; index < body.byteLength; index++) {
        bytes[index] = source.getUint8(index);
      }
      return bytes;
    }

    headers.set('Content-Type', 'application/json');
    return JSON.stringify(body);
  }

  private consumeLines(state: LuxSseParserState, observer: Subscriber<LuxChatAiStreamEvent>, flush: boolean): void {
    let lineEnd = state.buffer.search(/[\r\n]/);
    while (lineEnd !== -1) {
      if (state.buffer[lineEnd] === '\r' && lineEnd === state.buffer.length - 1 && !flush) {
        return;
      }
      const line = state.buffer.slice(0, lineEnd);
      const separatorLength = state.buffer[lineEnd] === '\r' && state.buffer[lineEnd + 1] === '\n' ? 2 : 1;
      state.buffer = state.buffer.slice(lineEnd + separatorLength);
      this.processLine(line, state, observer);
      if (observer.closed) {
        return;
      }
      lineEnd = state.buffer.search(/[\r\n]/);
    }

    if (flush && state.buffer.length > 0) {
      this.processLine(state.buffer, state, observer);
      state.buffer = '';
    }
  }

  private processLine(line: string, state: LuxSseParserState, observer: Subscriber<LuxChatAiStreamEvent>): void {
    if (line.length === 0) {
      this.dispatchEvent(state, observer);
      return;
    }

    if (line.startsWith(':')) {
      return;
    }

    const colonIndex = line.indexOf(':');
    const field = colonIndex === -1 ? line : line.slice(0, colonIndex);
    let value = colonIndex === -1 ? '' : line.slice(colonIndex + 1);
    if (value.startsWith(' ')) {
      value = value.slice(1);
    }

    if (field === 'event') {
      state.eventType = value;
    } else if (field === 'data') {
      state.dataLines.push(value);
    }
  }

  private dispatchEvent(state: LuxSseParserState, observer: Subscriber<LuxChatAiStreamEvent>): void {
    if (state.dataLines.length === 0) {
      state.eventType = '';
      return;
    }

    const data = state.dataLines.join('\n');
    let payload: unknown;
    try {
      payload = JSON.parse(data);
    } catch (error) {
      observer.error(new Error(`Invalid JSON in "${state.eventType || 'message'}" SSE event.`, { cause: error }));
      return;
    }

    observer.next({
      type: state.eventType || 'message',
      data,
      payload
    });
    state.eventType = '';
    state.dataLines = [];
  }

  private forwardAbort(signal: AbortSignal | undefined, abortController: AbortController): () => void {
    if (!signal) {
      return () => undefined;
    }

    if (signal.aborted) {
      abortController.abort();
      return () => undefined;
    }

    const abortHandler = () => abortController.abort();
    signal.addEventListener('abort', abortHandler, { once: true });

    return () => signal.removeEventListener('abort', abortHandler);
  }

  private wasAborted(internalSignal: AbortSignal, externalSignal: AbortSignal | undefined, error: unknown): boolean {
    return internalSignal.aborted || externalSignal?.aborted === true || (error instanceof DOMException && error.name === 'AbortError');
  }
}
