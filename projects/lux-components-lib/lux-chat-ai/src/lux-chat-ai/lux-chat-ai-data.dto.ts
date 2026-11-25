export interface LuxChatAiUserDto {
  user_id: string;
  user_name: string;
  email: string;
  roles: string[];
  logged_in: boolean;
}

export interface LuxChatAiUserInputDto {
  message_id: string;
  content: string;
  created_at: string;
}

export interface LuxChatAiSourceDto {
  source_id: string;
  title: string;
  content: string;
  link?: string | null;
  link_label?: string | null;
  filename?: string | null;
  chunk_number?: number | null;
  reference_code?: string | null;
  adapter_name?: string | null;
  extra_metadata?: Record<string, unknown> | null;
}

export interface LuxChatAiTurnUsageDto {
  total_input_tokens: number | null;
  total_output_tokens: number | null;
  last_input_tokens: number | null;
  peak_input_tokens: number | null;
  reasoning_tokens: number | null;
  cached_input_tokens: number | null;
}

interface LuxChatAiTurnStepBaseDto {
  step_id: string;
  step_index: number;
  step_type: string;
}

export interface LuxChatAiTextStepDto extends LuxChatAiTurnStepBaseDto {
  step_type: 'text';
  text: string;
}

export interface LuxChatAiReasoningStepDto extends LuxChatAiTurnStepBaseDto {
  step_type: 'reasoning';
  summary: string;
}

export interface LuxChatAiToolCallStepDto extends LuxChatAiTurnStepBaseDto {
  step_type: 'tool_call';
  tool_call_id: string;
  tool_name: string;
  args?: unknown;
}

export interface LuxChatAiToolResultStepDto extends LuxChatAiTurnStepBaseDto {
  step_type: 'tool_result';
  tool_call_id: string;
  status: 'ok' | 'error';
  origin: 'tool' | 'user';
  duration_ms?: number | null;
  source_ids: string[];
  error?: LuxChatAiErrorDto | null;
}

export interface LuxChatAiCompactionStepDto extends LuxChatAiTurnStepBaseDto {
  step_type: 'compaction';
  compaction_id: string;
  covered_messages: number;
  summary: string;
}

export interface LuxChatAiUnknownTurnStepDto extends LuxChatAiTurnStepBaseDto {
  step_type: 'unknown';
}

export type LuxChatAiTurnStepDto =
  | LuxChatAiTextStepDto
  | LuxChatAiReasoningStepDto
  | LuxChatAiToolCallStepDto
  | LuxChatAiToolResultStepDto
  | LuxChatAiCompactionStepDto
  | LuxChatAiUnknownTurnStepDto;

export interface LuxChatAiTurnDto {
  item_type: 'turn';
  turn_id: string;
  timeline_seq: number;
  status: 'running' | 'awaiting_elicitation' | 'completed' | string;
  input: LuxChatAiUserInputDto;
  steps: LuxChatAiTurnStepDto[];
  sources: LuxChatAiSourceDto[];
  usage: LuxChatAiTurnUsageDto | null;
  elicitation: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface LuxChatAiCompactionTimelineItemDto {
  item_type: 'compaction';
  timeline_seq: number;
  compaction_id: string;
  covered_messages: number;
  summary: string;
  created_at: string;
}

export type LuxChatAiTimelineItemDto = LuxChatAiTurnDto | LuxChatAiCompactionTimelineItemDto;

export interface LuxChatAiDataDto {
  chat_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  items: LuxChatAiTimelineItemDto[];
  has_more: boolean;
  next_cursor: string | null;
}

export interface LuxChatAiErrorDto {
  code: string;
  message: string;
  details?: { field?: string; reason?: string }[];
}

export interface LuxChatAiContextUsageDto {
  context_tokens: number | null;
  max_context_tokens: number | null;
  utilization: number | null;
  model: string | null;
  measured_at: string | null;
  source: 'measured' | 'unknown' | string;
  stale: boolean;
  token_breakdown?: Record<string, number | null> | null;
  compaction: {
    threshold: number | null;
    count: number;
    last_at: string | null;
    [key: string]: unknown;
  };
}

export interface LuxChatAiCompactionResultDto {
  performed: boolean;
  reason: string | null;
  covered_messages: number;
  marker: LuxChatAiCompactionTimelineItemDto | null;
}

export interface LuxChatAiStreamEvent<T = unknown> {
  type: string;
  data: string;
  payload?: T;
}
