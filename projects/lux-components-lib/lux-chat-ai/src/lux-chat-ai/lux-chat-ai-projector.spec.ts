import { LuxChatMessageData } from '@ihk-gfi/lux-components/lux-chat';
import { LuxChatAiLiveTurn } from './lux-chat-ai-stream';
import { projectAssistantTurn } from './lux-chat-ai-projector';

describe('LuxChatAi Turn-Projektion', () => {
  it('bildet Steps geordnet ab und ordnet Tool-Ergebnissen nur referenzierte Quellen zu', () => {
    const entry = new LuxChatMessageData('Assistant', '', new Date());
    entry.metadata.internal_messages = [];
    const turn: LuxChatAiLiveTurn = {
      turn_id: 'turn',
      timeline_seq: 1,
      input: { message_id: 'input', content: 'Hallo', created_at: '2026-01-01T00:00:00Z' },
      sources: [
        { source_id: 'one', title: 'Eins', content: '1' },
        { source_id: 'two', title: 'Zwei', content: '2' }
      ],
      steps: [
        {
          step_type: 'tool_result',
          step_id: 'result',
          step_index: 2,
          tool_call_id: 'call',
          status: 'ok',
          origin: 'tool',
          source_ids: ['two']
        },
        { step_type: 'text', step_id: 'text', step_index: 1, text: 'Antwort' },
        { step_type: 'tool_call', step_id: 'call', step_index: 0, tool_call_id: 'call', tool_name: 'search' }
      ]
    };
    projectAssistantTurn(entry, turn, (content) => content);
    const messages = entry.metadata.internal_messages;
    expect(messages.map((message: { type: string }) => message.type)).toEqual(['tool_call', 'content', 'tool_result']);
    expect(messages[2].name).toBe('search');
    expect(messages[2].result).toEqual([turn.sources[1]]);
    expect(entry.content).toBe('Antwort');
  });
});
