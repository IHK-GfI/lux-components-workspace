import { __assign } from 'tslib';
import { ChatSourceDto, CompactionStepDto, ToolCallStepDto, ToolResultStepDto, TurnDto, UserInputDto } from './lux-chat-ai-api-data.dtos';

export interface LuxSseRequestOptions {
  credentials?: RequestCredentials;
  signal?: AbortSignal;
}

export interface LuxSseParserState {
  buffer: string;
  eventType: string;
  dataLines: string[];
  decoder: TextDecoder;
}

export type ChatAiSseType =
  | 'turn_started'
  | 'reasoning_delta'
  | 'content_delta'
  | 'tool_call'
  | 'tool_result'
  | 'compaction_started'
  | 'compaction'
  | 'compaction_failed'
  | 'context_usage'
  | 'done'
  | 'error';

export const ChatAiSseTypes = [
  'turn_started',
  'reasoning_delta',
  'content_delta',
  'tool_call',
  'tool_result',
  'compaction_started',
  'compaction',
  'compaction_failed',
  'context_usage',
  'done',
  'error'
];

export interface LuxSseDto<T = unknown> {
  type: ChatAiSseType;
  data: string;
  payload: T;
}

// === SSEvents === //

interface ChatAiSSE {
  turn_id: string;
}

export interface TurnStartedEvent extends ChatAiSSE {
  timeline_seq: number;
  input: UserInputDto;
}

export interface ContentDeltaEvent extends ChatAiSSE {
  step_id: string;
  step_index: number;
  delta: string;
}

export type ReasoningDeltaEvent = ContentDeltaEvent;

export interface ToolCallEvent extends ChatAiSSE, ToolCallStepDto {}

export interface ToolResultEvent extends ChatAiSSE, ToolResultStepDto {
  sources: ChatSourceDto[];
}

export interface ContextUsageEvent extends ChatAiSSE {
  context_tokens: number;
  max_context_tokens: number | null;
  utilization: number | null;
  model: string | null;
  measured_at: string;
}

export type CompactionStartedEvent = ChatAiSSE;

export interface CompactionEvent extends ChatAiSSE, CompactionStepDto {}

export interface CompactionFailedEvent extends ChatAiSSE {
  reason: 'NO_SAFE_CUTOFF' | 'SUMMARY_FAILED';
}

export interface ElicitationRequestEvent extends ChatAiSSE {
  elicitation_id: string;
  tool_call_id: string;
  message: string;
  requested_schema: Map<string, any>;
}

export type DoneElicitationEvent = ChatAiSSE;

export interface DoneEvent {
  turn: TurnDto;
}

export interface ErrorEvent {
  turn_id: string | null;
  code: string;
  message: string;
}
