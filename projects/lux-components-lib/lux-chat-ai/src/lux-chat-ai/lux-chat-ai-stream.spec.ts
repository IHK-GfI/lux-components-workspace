import { LuxChatAiStreamEvent } from './lux-chat-ai-data.dto';
import { parseChatAiStreamEvent, updateChatAiLiveTurn } from './lux-chat-ai-stream';

function event(type: string, payload: unknown): LuxChatAiStreamEvent {
  return { type, data: JSON.stringify(payload), payload };
}

describe('LuxChatAi stream processing', () => {
  it('baut Steps und Quellen anhand ihrer Identität auf', () => {
    const started = parseChatAiStreamEvent(
      event('turn_started', {
        turn_id: 'turn',
        timeline_seq: 2,
        input: { message_id: 'input', content: 'Hallo', created_at: '2026-01-01T00:00:00Z' }
      })
    );
    expect(started?.type).toBe('started');
    if (started?.type !== 'started') return;

    const delta = parseChatAiStreamEvent(event('content_delta', { turn_id: 'turn', step_id: 'text', step_index: 2, delta: 'Hallo' }));
    const call = parseChatAiStreamEvent(
      event('tool_call', {
        turn_id: 'turn',
        step_id: 'call',
        step_index: 0,
        step_type: 'tool_call',
        tool_call_id: 'tool',
        tool_name: 'search'
      })
    );
    const result = parseChatAiStreamEvent(
      event('tool_result', {
        turn_id: 'turn',
        step_id: 'result',
        step_index: 1,
        step_type: 'tool_result',
        tool_call_id: 'tool',
        status: 'ok',
        origin: 'tool',
        source_ids: ['source'],
        sources: [{ source_id: 'source', title: 'Titel', content: 'Inhalt' }]
      })
    );
    if (delta?.type !== 'delta' || call?.type !== 'step' || result?.type !== 'step') fail('Events konnten nicht gelesen werden');
    else {
      let turn = updateChatAiLiveTurn(started.turn, delta);
      turn = updateChatAiLiveTurn(turn, call);
      turn = updateChatAiLiveTurn(turn, result);
      turn = updateChatAiLiveTurn(turn, { ...delta, delta: ' Welt' });
      expect(turn.steps.map((step) => step.step_type)).toEqual(['tool_call', 'tool_result', 'text']);
      expect(turn.steps[2]).toEqual(jasmine.objectContaining({ text: 'Hallo Welt' }));
      expect(turn.sources.length).toBe(1);
      expect(started.turn.steps.length).toBe(0);
    }
  });

  it('ignoriert unbekannte Events und lehnt ungültige bekannte Events ab', () => {
    expect(parseChatAiStreamEvent(event('future_event', null))).toBeUndefined();
    expect(() => parseChatAiStreamEvent(event('done', {}))).toThrowError();
    expect(() => parseChatAiStreamEvent(event('content_delta', { delta: 'x' }))).toThrowError();
    expect(() =>
      parseChatAiStreamEvent(
        event('tool_result', {
          turn_id: 'turn',
          step_id: 'step',
          step_index: 0,
          step_type: 'tool_result',
          tool_call_id: 'call',
          origin: 'tool',
          source_ids: [],
          sources: []
        })
      )
    ).toThrowError();
  });
});
