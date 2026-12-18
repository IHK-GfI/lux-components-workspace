//Dto containing user input.
export interface UserInputDto {
  message_id: string;
  content: string;
  created_at: string;
}

//Dto that returns if a new chat is created, list of chats is being requested or a title is generated for a chat.
export interface ChatSummaryDto {
  chat_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  _time?: Date;
}

// prettier-ignore
export interface ChatSourceDto {
  source_id: string;                  //Source id
  ref: string;                        //Reference code provided by the backend
  cited: boolean;                     //Whether this source has been used in the generated Answers
  server: string;                     //The resource origin (mcp server or other origin)
  title: string;                      //Title of the resource, could be file name or other Headline
  content: string;                    //The actual content of this source (source-chunk)
  url?: string;                       //The Url where this source can be found
  document_id?: string;               //Referenced document id
  locator?: string;                   //Chunk number if source is chunked
  kind?: string;                      //Some kind of source type identifier
  origin?: string;                    //Source origin name, from where this source originates
  date_modified?: string;             //Last modified date
  attributes?: Map<string, string>;   //Other attributes / metadata provided by the source origin
}

//====================================================================================
//= Error Data                                                                       =
//====================================================================================

export interface ToolResultErrorDto {
  code: string;
  message: string;
}

//====================================================================================
//= Turn Step                                                                        =
//====================================================================================

export class TextStepDto {
  readonly step_type = 'text' as const;

  constructor(
    public step_id: string,
    public step_index: number,
    public text: string
  ) {}
}

export class ReasoningStepDto {
  readonly step_type = 'reasoning' as const;

  constructor(
    public step_id: string,
    public step_index: number,
    public summary: string
  ) {}
}

export class ToolCallStepDto {
  readonly step_type = 'tool_call' as const;

  constructor(
    public step_id: string,
    public step_index: number,
    public tool_call_id: string,
    public tool_name: string,
    public args: any
  ) {}
}

export interface ToolResultStepDto {
  step_id: string;
  step_index: number;
  step_type?: 'tool_result';
  tool_call_id: string;
  status: 'ok' | 'error';
  origin: 'tool' | 'user';
  duration_ms: number;
  source_ids: string[];
  //When streaming sources will provide the link_labels for stream-rendering, but when loading an existing chat from the backend this field will not be provided as sources are passed by the parent TurnDto.
  sources?: ChatSourceDto[];
  error: ToolResultErrorDto | null;
}

export class CompactionStepDto {
  readonly step_type = 'compaction' as const;

  constructor(
    public step_id: string,
    public step_index: number,
    public compaction_id: string,
    public covered_messages: number,
    public summary: string
  ) {}
}

export type TurnStepDto = TextStepDto | ReasoningStepDto | ToolCallStepDto | ToolResultStepDto | CompactionStepDto;

//====================================================================================
//= Turn Dto                                                                         =
//====================================================================================

export interface TurnUsageDto {
  total_input_tokens: number | null;
  total_output_tokens: number | null;
  last_input_tokens: number | null;
  peak_input_tokens: number | null;
  reasoning_tokens: number | null;
  cached_input_tokens: number | null;
}

// item_type: Literal["turn"] = "turn"
// turn_id: UUID
// timeline_seq: int
// # Nur sichtbare Turns werden ausgeliefert; `cancelled`/`error` sind verworfen und
// # erreichen den Client allein über das SSE-`error`-Event.
// status: Literal["running", "awaiting_elicitation", "completed"]
// input: UserInputDto
// steps: list[TurnStepDto] = Field(default_factory=list)
// sources: list[MessageSourceDto] = Field(default_factory=list)
// usage: TurnUsageDto | None = None
// elicitation: ElicitationStateDto | None = None
// created_at: datetime
// updated_at: datetime

export interface TurnDto {
  item_type: 'turn';
  turn_id: string;
  timeline_seq: number;
  status: 'running' | 'awaiting_elicitation' | 'completed';
  input: UserInputDto;
  steps: TurnStepDto[];
  sources: ChatSourceDto[];
  usage: TurnUsageDto | null;
  elicitation: any; //TODO: elicitation is currently not being used.
  created_at: string;
  updated_at: string;
}

export interface CompactionTimelineItemDto {
  item_type: 'compaction';
  compaction_id: string;
  timeline_seq: number;
  covered_messages: number;
  summary: string;
  created_at: string;
}

export type TimelineItem = TurnDto | CompactionTimelineItemDto;

export interface ChatTimelineDto {
  chat_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
  items: TimelineItem[];
  has_more: boolean;
  next_cursor: string | null;
}
