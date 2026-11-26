import { LuxChatMessageData } from '@ihk-gfi/lux-components/lux-chat';
import { LuxChatAiSourceDto, LuxChatAiTurnDto, LuxChatAiTurnStepDto } from './lux-chat-ai-data.dto';
import { LuxChatAiLiveTurn } from './lux-chat-ai-stream';

export type LuxChatAiInternalMessage = Record<string, unknown> & {
  type: string;
  step_id?: string;
  step_index?: number;
  _startTime?: number;
  _timeTook?: number;
  id?: string;
  name?: string;
  args?: unknown;
  status?: 'ok' | 'error';
};

export function projectAssistantTurn(
  entry: LuxChatMessageData,
  turn: LuxChatAiTurnDto | LuxChatAiLiveTurn,
  renderText: (content: string, sources: LuxChatAiSourceDto[]) => string
): void {
  const previousMessages = entry.metadata.internal_messages as LuxChatAiInternalMessage[];
  const previousByStepId = new Map(previousMessages.filter((message) => message.step_id).map((message) => [message.step_id, message]));
  const messages: LuxChatAiInternalMessage[] = [];

  entry.content = '';
  if ('updated_at' in turn) entry.time = new Date(turn.updated_at);
  entry.metadata.turn_id = turn.turn_id;
  entry.metadata.sources = turn.sources;
  entry.metadata.internal_messages = messages;

  for (const step of [...turn.steps].sort((a, b) => a.step_index - b.step_index)) {
    projectStep(entry, step, messages, turn.sources, renderText);
  }

  for (const message of messages) {
    const previous = previousByStepId.get(message.step_id);
    if (previous) {
      message._startTime = previous._startTime;
      message._timeTook = previous._timeTook;
    }
  }
}

function projectStep(
  entry: LuxChatMessageData,
  step: LuxChatAiTurnStepDto,
  messages: LuxChatAiInternalMessage[],
  sources: LuxChatAiSourceDto[],
  renderText: (content: string, sources: LuxChatAiSourceDto[]) => string
): void {
  if (step.step_type === 'text') {
    entry.content += step.text;
    messages.push({
      type: 'content',
      step_id: step.step_id,
      step_index: step.step_index,
      content: step.text,
      _visible_content: renderText(step.text, sources)
    });
  } else if (step.step_type === 'reasoning') {
    messages.push({ type: 'reasoning', step_id: step.step_id, step_index: step.step_index, summary: step.summary });
  } else if (step.step_type === 'tool_call') {
    messages.push({
      type: 'tool_call',
      step_id: step.step_id,
      step_index: step.step_index,
      id: step.tool_call_id,
      name: step.tool_name,
      args: step.args
    });
  } else if (step.step_type === 'tool_result') {
    const call = messages.find((message) => message.type === 'tool_call' && message.id === step.tool_call_id);
    messages.push({
      type: 'tool_result',
      step_id: step.step_id,
      step_index: step.step_index,
      id: step.tool_call_id,
      name: call?.name,
      args: call?.args,
      status: step.status,
      origin: step.origin,
      duration_ms: step.duration_ms,
      result: sources.filter((source) => step.source_ids.includes(source.source_id)),
      error: step.error
    });
  } else if (step.step_type === 'compaction') {
    messages.push({
      type: 'compaction',
      step_id: step.step_id,
      step_index: step.step_index,
      summary: step.summary,
      covered_messages: step.covered_messages
    });
  }
}
