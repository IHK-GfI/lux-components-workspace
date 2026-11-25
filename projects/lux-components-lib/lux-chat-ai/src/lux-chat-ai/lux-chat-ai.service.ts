import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { LuxChatAiSummaryDto } from './lux-chat-ai-summary.dto';
import {
  LuxChatAiCompactionResultDto,
  LuxChatAiContextUsageDto,
  LuxChatAiDataDto,
  LuxChatAiStreamEvent,
  LuxChatAiUserDto
} from './lux-chat-ai-data.dto';
import { LuxSseService } from './lux-sse.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable({
  providedIn: 'root'
})
export class LuxChatAiService {
  private http = inject(HttpClient);
  private sseService = inject(LuxSseService);

  public getCurrentUser(url: string | undefined): Observable<LuxChatAiUserDto> {
    return this.http.get<LuxChatAiUserDto>(this.endpoint(url, '/users/me'));
  }

  public createNewChat(url: string | undefined): Observable<LuxChatAiSummaryDto> {
    return this.http.post<LuxChatAiSummaryDto>(this.endpoint(url, '/chats'), {});
  }

  public getChatById(url: string | undefined, chatId: string, limit = 50, before?: string | null): Observable<LuxChatAiDataDto> {
    let params = new HttpParams().set('limit', limit);
    if (before) {
      params = params.set('before', before);
    }
    return this.http.get<LuxChatAiDataDto>(this.endpoint(url, `/chats/${encodeURIComponent(chatId)}`), { params });
  }

  public getAllChats(url: string | undefined, offset = 0, limit = 20): Observable<LuxChatAiSummaryDto[]> {
    const params = new HttpParams().set('offset', offset).set('limit', limit);
    return this.http.get<LuxChatAiSummaryDto[]>(this.endpoint(url, '/chats'), { params });
  }

  public deleteChat(url: string | undefined, chatId: string): Observable<void> {
    return this.http.delete<void>(this.endpoint(url, `/chats/${encodeURIComponent(chatId)}`));
  }

  public postChatMessageStream(
    url: string | undefined,
    content: string,
    chatId: string,
    clientMessageId: string = this.createClientMessageId(),
    signal?: AbortSignal
  ): Observable<LuxChatAiStreamEvent> {
    if (content.length < 1 || content.length > 10_000) {
      throw new RangeError('Chat message content must contain between 1 and 10,000 characters.');
    }
    return this.sseService.postStream(
      this.endpoint(url, `/chats/${encodeURIComponent(chatId)}/messages`),
      { content, client_message_id: clientMessageId },
      { credentials: 'same-origin', signal }
    );
  }

  public generateTitleForChat(url: string | undefined, chatId: string): Observable<LuxChatAiSummaryDto> {
    return this.http.post<LuxChatAiSummaryDto>(this.endpoint(url, `/chats/${encodeURIComponent(chatId)}/title`), {});
  }

  public getChatContext(url: string | undefined, chatId: string): Observable<LuxChatAiContextUsageDto> {
    return this.http.get<LuxChatAiContextUsageDto>(this.endpoint(url, `/chats/${encodeURIComponent(chatId)}/context`));
  }

  public compactChat(url: string | undefined, chatId: string): Observable<LuxChatAiCompactionResultDto> {
    return this.http.post<LuxChatAiCompactionResultDto>(this.endpoint(url, `/chats/${encodeURIComponent(chatId)}/compaction`), {});
  }

  private endpoint(url: string | undefined, path: string): string {
    if (!url?.trim()) {
      throw new Error('luxBaseUrl must be configured and include the API base path.');
    }
    return `${url.replace(/\/+$/, '')}${path}`;
  }

  private createClientMessageId(): string {
    return uuidv4();
    // if (!globalThis.crypto?.randomUUID) {
    //   throw new Error('crypto.randomUUID is required to send chat messages safely.');
    // }
    // return globalThis.crypto.randomUUID();
  }
}
