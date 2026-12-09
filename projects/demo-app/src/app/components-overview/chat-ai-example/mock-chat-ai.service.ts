import { Injectable } from '@angular/core';
import { LuxChatAiDataDto, LuxChatAiService } from '@ihk-gfi/lux-components/lux-chat-ai';

@Injectable({
  providedIn: 'root'
})
export class MockLuxChatAiService extends LuxChatAiService {
  private chatDto?: LuxChatAiDataDto;
  private readonly chatId = 'chat1';
}
