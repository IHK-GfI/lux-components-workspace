import {
  LuxChatAiSourceDto,
  LuxChatAiStreamEvent,
  LuxChatAiTurnDto,
  LuxChatAiTurnStepDto,
  LuxChatAiUserInputDto
} from './lux-chat-ai-data.dto';

export interface LuxChatAiLiveTurn {
  turn_id: string;
  timeline_seq: number;
  input: LuxChatAiUserInputDto;
  steps: LuxChatAiTurnStepDto[];
  sources: LuxChatAiSourceDto[];
}

interface StepEvent {
  type: 'step';
  turnId: string;
  step: LuxChatAiTurnStepDto;
  sources: LuxChatAiSourceDto[];
}

interface DeltaEvent {
  type: 'delta';
  turnId: string;
  stepId: string;
  stepIndex: number;
  delta: string;
  stepType: 'text' | 'reasoning';
}

export type LuxChatAiParsedEvent =
  | { type: 'started'; turn: LuxChatAiLiveTurn }
  | DeltaEvent
  | StepEvent
  | { type: 'done'; turn: LuxChatAiTurnDto }
  | { type: 'error'; turnId: string | null; code: string; message: string }
  | { type: 'compaction_started' | 'compaction_failed'; turnId: string }
  | {
      type: 'context_usage';
      turnId: string;
      contextTokens: number | null;
      maxContextTokens: number | null;
      utilization: number | null;
      model: string | null;
      measuredAt: string | null;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function stringValue(value: unknown): value is string {
  return typeof value === 'string';
}

function identifier(value: unknown): value is string {
  return stringValue(value) && value.length > 0;
}

function indexValue(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function nullableString(value: unknown): value is string | null {
  return value === null || stringValue(value);
}

function nullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value));
}

function isInput(value: unknown): value is LuxChatAiUserInputDto {
  return isRecord(value) && identifier(value['message_id']) && stringValue(value['content']) && stringValue(value['created_at']);
}

function isSource(value: unknown): value is LuxChatAiSourceDto {
  return (
    isRecord(value) &&
    identifier(value['source_id']) &&
    stringValue(value['title']) &&
    stringValue(value['content']) &&
    (value['link'] == null || stringValue(value['link'])) &&
    (value['link_label'] == null || stringValue(value['link_label'])) &&
    (value['filename'] == null || stringValue(value['filename'])) &&
    (value['reference_code'] == null || stringValue(value['reference_code']))
  );
}

function isStep(value: unknown): value is LuxChatAiTurnStepDto {
  if (!isRecord(value) || !identifier(value['step_id']) || !indexValue(value['step_index'])) return false;
  switch (value['step_type']) {
    case 'text':
      return stringValue(value['text']);
    case 'reasoning':
      return stringValue(value['summary']);
    case 'tool_call':
      return identifier(value['tool_call_id']) && stringValue(value['tool_name']);
    case 'tool_result':
      return (
        identifier(value['tool_call_id']) &&
        (value['status'] === 'ok' || value['status'] === 'error') &&
        (value['origin'] === 'tool' || value['origin'] === 'user') &&
        Array.isArray(value['source_ids']) &&
        value['source_ids'].every(identifier) &&
        (value['duration_ms'] == null || nullableNumber(value['duration_ms'])) &&
        (value['error'] == null ||
          (isRecord(value['error']) && stringValue(value['error']['code']) && stringValue(value['error']['message'])))
      );
    case 'compaction':
      return identifier(value['compaction_id']) && indexValue(value['covered_messages']) && stringValue(value['summary']);
    default:
      return stringValue(value['step_type']);
  }
}

function isTurn(value: unknown): value is LuxChatAiTurnDto {
  return (
    isRecord(value) &&
    value['item_type'] === 'turn' &&
    identifier(value['turn_id']) &&
    indexValue(value['timeline_seq']) &&
    stringValue(value['status']) &&
    isInput(value['input']) &&
    Array.isArray(value['steps']) &&
    value['steps'].every(isStep) &&
    Array.isArray(value['sources']) &&
    value['sources'].every(isSource) &&
    stringValue(value['created_at']) &&
    stringValue(value['updated_at']) &&
    (value['usage'] === null || isRecord(value['usage'])) &&
    (value['elicitation'] === null || isRecord(value['elicitation']))
  );
}

export function parseChatAiStreamEvent(event: LuxChatAiStreamEvent): LuxChatAiParsedEvent | undefined {
  const knownTypes = [
    'turn_started',
    'content_delta',
    'reasoning_delta',
    'tool_call',
    'tool_result',
    'compaction',
    'compaction_started',
    'compaction_failed',
    'context_usage',
    'done',
    'error'
  ];
  if (!knownTypes.includes(event.type)) return undefined;
  const payload = event.payload;
  if (!isRecord(payload)) throw new Error(`Ungültige Nutzdaten für Stream-Ereignis ${event.type}.`);

  if (event.type === 'turn_started' && identifier(payload['turn_id']) && indexValue(payload['timeline_seq']) && isInput(payload['input'])) {
    return {
      type: 'started',
      turn: {
        turn_id: payload['turn_id'],
        timeline_seq: payload['timeline_seq'],
        input: payload['input'],
        steps: [],
        sources: []
      }
    };
  }
  if (
    (event.type === 'content_delta' || event.type === 'reasoning_delta') &&
    identifier(payload['turn_id']) &&
    identifier(payload['step_id']) &&
    indexValue(payload['step_index']) &&
    stringValue(payload['delta'])
  ) {
    return {
      type: 'delta',
      turnId: payload['turn_id'],
      stepId: payload['step_id'],
      stepIndex: payload['step_index'],
      delta: payload['delta'],
      stepType: event.type === 'content_delta' ? 'text' : 'reasoning'
    };
  }
  if (
    (event.type === 'tool_call' || event.type === 'tool_result' || event.type === 'compaction') &&
    identifier(payload['turn_id']) &&
    payload['step_type'] === event.type &&
    isStep(payload) &&
    (event.type !== 'tool_result' || (Array.isArray(payload['sources']) && payload['sources'].every(isSource)))
  ) {
    return {
      type: 'step',
      turnId: payload['turn_id'],
      step: payload,
      sources: event.type === 'tool_result' ? (payload['sources'] as LuxChatAiSourceDto[]) : []
    };
  }
  if (event.type === 'done' && isTurn(payload['turn'])) return { type: 'done', turn: payload['turn'] };
  if (
    event.type === 'error' &&
    (payload['turn_id'] == null || stringValue(payload['turn_id'])) &&
    stringValue(payload['code']) &&
    stringValue(payload['message'])
  ) {
    return { type: 'error', turnId: payload['turn_id'] ?? null, code: payload['code'], message: payload['message'] };
  }
  if ((event.type === 'compaction_started' || event.type === 'compaction_failed') && stringValue(payload['turn_id'])) {
    return { type: event.type, turnId: payload['turn_id'] };
  }
  if (
    event.type === 'context_usage' &&
    stringValue(payload['turn_id']) &&
    nullableNumber(payload['context_tokens']) &&
    nullableNumber(payload['max_context_tokens']) &&
    nullableNumber(payload['utilization']) &&
    nullableString(payload['model']) &&
    nullableString(payload['measured_at'])
  ) {
    return {
      type: 'context_usage',
      turnId: payload['turn_id'],
      contextTokens: payload['context_tokens'],
      maxContextTokens: payload['max_context_tokens'],
      utilization: payload['utilization'],
      model: payload['model'],
      measuredAt: payload['measured_at']
    };
  }
  throw new Error(`Ungültige Nutzdaten für Stream-Ereignis ${event.type}.`);
}

export function updateChatAiLiveTurn(turn: LuxChatAiLiveTurn, event: DeltaEvent | StepEvent): LuxChatAiLiveTurn {
  if (event.turnId !== turn.turn_id) throw new Error('Das Stream-Ereignis gehört zu einem anderen Turn.');
  const steps = [...turn.steps];
  if (event.type === 'delta') {
    const index = steps.findIndex((step) => step.step_id === event.stepId);
    const existing = index < 0 ? undefined : steps[index];
    if (existing && (existing.step_type !== event.stepType || existing.step_index !== event.stepIndex)) {
      throw new Error('Das Stream-Ereignis widerspricht dem vorhandenen Step.');
    }
    const step: LuxChatAiTurnStepDto =
      event.stepType === 'text'
        ? {
            step_type: 'text',
            step_id: event.stepId,
            step_index: event.stepIndex,
            text: (existing?.step_type === 'text' ? existing.text : '') + event.delta
          }
        : {
            step_type: 'reasoning',
            step_id: event.stepId,
            step_index: event.stepIndex,
            summary: (existing?.step_type === 'reasoning' ? existing.summary : '') + event.delta
          };
    if (index < 0) steps.push(step);
    else steps[index] = step;
  } else {
    if (steps.some((step) => step.step_id === event.step.step_id)) throw new Error('Doppelte Step-ID im Stream.');
    steps.push(event.step);
  }
  steps.sort((a, b) => a.step_index - b.step_index);
  const sources = [...turn.sources];
  if (event.type === 'step') {
    for (const source of event.sources) {
      const index = sources.findIndex((item) => item.source_id === source.source_id);
      if (index < 0) sources.push(source);
      else sources[index] = source;
    }
  }
  return { ...turn, steps, sources };
}
