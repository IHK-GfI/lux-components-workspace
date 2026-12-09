import { ChangeDetectorRef, Component, inject, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LuxChatData, LuxChatMessageData, LuxChatPopupComponent } from '@ihk-gfi/lux-components/lux-chat';
import { LuxChatAiComponent, LuxChatAiService } from '@ihk-gfi/lux-components/lux-chat-ai';
import { MockLuxChatAiService } from './mock-chat-ai.service';
import { LuxToggleAcComponent } from '@ihk-gfi/lux-components';
import { ExampleBaseStructureComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-structure/example-base-structure.component';
import { ExampleBaseContentComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-content/example-base-content.component';
import { ExampleBaseSimpleOptionsComponent } from '../../example-base/example-base-root/example-base-subcomponents/example-base-options/example-base-simple-options.component';

@Component({
  selector: 'app-chat-ai-example',
  imports: [
    ExampleBaseStructureComponent,
    ExampleBaseContentComponent,
    ExampleBaseSimpleOptionsComponent,
    LuxChatPopupComponent,
    LuxChatAiComponent,
    LuxToggleAcComponent,
    CommonModule
  ],
  providers: [{ provide: LuxChatAiService, useExisting: MockLuxChatAiService }],
  templateUrl: './chat-ai-example.component.html'
})
export class ChatAiExampleComponent {
  public showChatPopup = false;
  public loadedChatId?: string;
  public luxChatShowMetadata = false;

  public chatData = new LuxChatData('Neuer Chat', new Date(), []);

  private chatAi = viewChild(LuxChatAiComponent);
  private changeDetection = inject(ChangeDetectorRef);

  /** Test helper: shows a chatbot message with the given markdown content in the currently visible chat. */
  public showBotMessage(markdown: string): void {
    const chat = this.chatAi();
    if (!chat) {
      console.warn('showBotMessage: no lux-chat-ai component is visible.');
      return;
    }

    const message = new LuxChatMessageData('My Chatbot', markdown, new Date());
    message.metadata.internal_messages = [{ step_type: 'text', step_id: crypto.randomUUID(), step_index: 0, text: markdown }];
    message.metadata._showSteps = false;
    chat.luxChatData.addMessage(message);
    this.changeDetection.markForCheck();
  }

  public onChatIdChange(chatId?: string) {
    this.loadedChatId = chatId;
  }
}
