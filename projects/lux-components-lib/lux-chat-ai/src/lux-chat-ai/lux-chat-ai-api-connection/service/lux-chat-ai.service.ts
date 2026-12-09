import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { v4 as uuidv4 } from 'uuid';
import { LuxSseService } from './lux-sse.service';
import { filter, Observable, tap } from 'rxjs';
import { ChatSummaryDto, ChatTimelineDto } from '../data/lux-chat-ai-api-data.dtos';
import { ChatAiSseTypes, LuxSseDto } from '../data/lux-chat-ai-sse-data.dtos';

@Injectable({
  providedIn: 'root'
})
export class LuxChatAiService {
  private sseHandler = inject(LuxSseService);
  private http = inject(HttpClient);

  private createClientMessageId(): string {
    return uuidv4();
  }

  private endpoint(url: string | undefined, path: string): string {
    if (!url?.trim()) {
      throw new Error('luxBaseUrl must be configured and include the API base path.');
    }
    return `${url.replace(/\/+$/, '')}${path}`;
  }

  public createNewChat(url: string | undefined): Observable<ChatSummaryDto> {
    return this.http.post<ChatSummaryDto>(this.endpoint(url, '/chats'), {});
  }

  public getChatById(url: string | undefined, chatId: string, limit = 50, before?: string | null): Observable<ChatTimelineDto> {
    let params = new HttpParams();

    params = params.set('limit', limit);
    if (before) params = params.set('before', before);

    return this.http.get<ChatTimelineDto>(this.endpoint(url, `/chats/${encodeURIComponent(chatId)}`), { params });
  }

  public listAllChats(url: string | undefined, offset = 0, limit = 20): Observable<ChatSummaryDto[]> {
    let params = new HttpParams();
    params = params.set('offset', offset);
    params = params.set('limit', limit);

    return this.http.get<ChatSummaryDto[]>(this.endpoint(url, '/chats'), { params });
  }

  public postChatMessageStream(
    url: string | undefined,
    content: string,
    chatId: string,
    clientMessageId: string = this.createClientMessageId()
  ): Observable<LuxSseDto> {
    //TODO: Check this in the ui mask. Disable send button if limit is reached.
    if (content.length < 1 || content.length > 10_000) {
      throw new RangeError('Chat message content must contain between 1 and 10,000 characters.');
    }

    return this.sseHandler
      .postStream(
        this.endpoint(url, `/chats/${encodeURIComponent(chatId)}/messages`),
        { content, client_message_id: clientMessageId },
        { credentials: 'same-origin' }
      )
      .pipe(filter((sse) => this.isValidSseEvent(sse)));
  }

  private isValidSseEvent(sse: LuxSseDto): boolean {
    return ChatAiSseTypes.includes(sse.type);
  }

  public generateTitleForChat(url: string | undefined, chatId: string): Observable<ChatSummaryDto> {
    return this.http.post<ChatSummaryDto>(this.endpoint(url, `/chats/${encodeURIComponent(chatId)}/title`), {});
  }
}
