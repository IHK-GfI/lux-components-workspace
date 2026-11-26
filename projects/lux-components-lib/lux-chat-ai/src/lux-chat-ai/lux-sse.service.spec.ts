import { LuxSseService } from './lux-sse.service';
import { HttpErrorResponse } from '@angular/common/http';

describe('LuxSseService', () => {
  let service: LuxSseService;

  beforeEach(() => {
    service = new LuxSseService();
  });

  it('parses chunked frames, ignores keepalive comments, and sends same-origin POST credentials', (done) => {
    const encodedChunks = [
      'event: content_delta\r',
      '\ndata: {"delta":"Hello"}\r\n\r\n: keepalive\n\n',
      'event: done\n',
      'data: {"complete":true}\n\n'
    ].map((chunk) => new TextEncoder().encode(chunk));
    const fetchFn = jasmine.createSpy('fetch').and.callFake((_url: RequestInfo | URL, init?: RequestInit) => {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          for (const chunk of encodedChunks) {
            controller.enqueue(chunk);
          }
          controller.close();
        }
      });
      return Promise.resolve(
        new Response(body, {
          headers: { 'Content-Type': 'text/event-stream; charset=utf-8' }
        })
      );
    });

    const events: { type: string; data: string; payload?: unknown }[] = [];
    service.postStream('/api/chats/chat1/messages', { content: 'hello' }, { fetchFn }).subscribe({
      next: (event) => events.push(event),
      error: done.fail,
      complete: () => {
        expect(events).toEqual([
          { type: 'content_delta', data: '{"delta":"Hello"}', payload: { delta: 'Hello' } },
          { type: 'done', data: '{"complete":true}', payload: { complete: true } }
        ]);
        const request = fetchFn.calls.mostRecent().args[1];
        expect(request?.method).toBe('POST');
        expect(request?.credentials).toBe('same-origin');
        expect(new Headers(request?.headers).get('Accept')).toBe('text/event-stream');
        expect(request?.body).toBe('{"content":"hello"}');
        done();
      }
    });
  });

  it('rejects a successful non-SSE response instead of parsing a login page', (done) => {
    const fetchFn = jasmine
      .createSpy('fetch')
      .and.returnValue(Promise.resolve(new Response('<html>login</html>', { headers: { 'Content-Type': 'text/html' } })));

    service.postStream('/api/chats/chat1/messages', {}, { fetchFn }).subscribe({
      next: () => done.fail('Unexpected stream event'),
      error: (error: Error) => {
        expect(error.message).toContain('text/event-stream');
        done();
      },
      complete: () => done.fail('Unexpected stream completion')
    });
  });

  it('erhält Status und strukturierte Fehlerdaten bei HTTP-Fehlern', (done) => {
    const fetchFn = jasmine.createSpy('fetch').and.returnValue(
      Promise.resolve(
        new Response(JSON.stringify({ code: 'TURN_ACTIVE', message: 'Aktiv' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' }
        })
      )
    );
    service.postStream('/api/chats/chat1/messages', {}, { fetchFn }).subscribe({
      next: () => done.fail('Unexpected stream event'),
      error: (error: HttpErrorResponse) => {
        expect(error.status).toBe(409);
        expect(error.error).toEqual({ code: 'TURN_ACTIVE', message: 'Aktiv' });
        done();
      },
      complete: () => done.fail('Unexpected stream completion')
    });
  });
});
