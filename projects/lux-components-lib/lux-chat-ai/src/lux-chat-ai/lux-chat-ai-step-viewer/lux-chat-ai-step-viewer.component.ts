import { CommonModule } from '@angular/common';
import { Component, computed, effect, input } from '@angular/core';
import { LuxChatData, LuxChatMessageData } from '@ihk-gfi/lux-components/lux-chat';
import { LuxChatAiDataViewerComponent } from '../lux-chat-ai-data-viewer/lux-chat-ai-data-viewer.component';
import { LuxMarkdownComponent } from '@ihk-gfi/lux-components/lux-markdown';
import { LuxSanitizeConfig } from '@ihk-gfi/lux-components/lux-html';

@Component({
  selector: 'lux-chat-ai-step-viewer',
  standalone: true,
  imports: [CommonModule, LuxChatAiDataViewerComponent, LuxMarkdownComponent],
  templateUrl: './lux-chat-ai-step-viewer.component.html'
})
export class LuxChatAiStepViewerComponent {
  public sanitizeConfig: LuxSanitizeConfig = {
    forbiddenTags: ['code', 'pre'],
    addAllowedAttrs: ['target']
  };

  public luxMessageData = input<LuxChatMessageData>();

  private internalMessages = computed(() => {
    const data = this.luxMessageData();
    if (!data) return null;
    const internal_messages = data.metadata.internal_messages;

    if (internal_messages) return internal_messages;
    return [];
  });

  public lastStep = computed(() => {
    const internal_messages = this.internalMessages();

    if (internal_messages.length === 0) return null;

    return internal_messages[internal_messages.length - 1];
  });

  public lastStepTitle = computed(() => {
    const step = this.lastStep();
    if (!step) return 'Thinking ...';

    return this.stepTitle(step);
  });

  constructor() {
    effect(() => {
      console.log('MSG:', this.luxMessageData());
    });

    effect(() => {
      console.log('lastStep:', this.lastStep());
    });

    effect(() => {
      console.log('lastStepTitle:', this.lastStepTitle());
    });
  }

  public stepTitle(step: any) {
    if (step.type === 'content') {
      return 'Finished ' + (this.internalMessages().length - 1) + ' steps...';
    } else if (step.type === 'reasoning') {
      const timeTookInSeconds = Math.floor((step._timeTook / 1000.0) * 10) / 10;

      return 'Thinking ' + timeTookInSeconds + 's ...';
    } else if (step.type === 'tool_result') {
      return 'Tool: [' + step.name + ']';
    }

    return 'TODO: CHECK IF THIS STATE CANNOT BE REACHED.';
  }

  public viewExpanded() {
    const lastMessage = this.lastStep();
    if (!lastMessage) return true;
    return lastMessage.type !== 'content';
  }
}
