import { CommonModule } from '@angular/common';
import { Component, effect, input } from '@angular/core';
import { LuxChatMessageData } from '@ihk-gfi/lux-components/lux-chat';
import { LuxMarkdownComponent } from '@ihk-gfi/lux-components/lux-markdown';
import { LuxSanitizeConfig } from '@ihk-gfi/lux-components/lux-html';
import { LuxChatAiInternalMessage } from '../lux-chat-ai-projector';

@Component({
  selector: 'lux-chat-ai-step-viewer',
  standalone: true,
  imports: [CommonModule, LuxMarkdownComponent],
  templateUrl: './lux-chat-ai-step-viewer.component.html'
})
export class LuxChatAiStepViewerComponent {
  public sanitizeConfig: LuxSanitizeConfig = {
    forbiddenTags: ['code', 'pre'],
    addAllowedAttrs: ['target']
  };

  public luxMessageData = input<LuxChatMessageData>();

  constructor() {
    effect(() => {
      console.log(this.luxMessageData());
    });
  }

  private getInternalMessages() {
    const data = this.luxMessageData();
    if (!data) return null;
    return data.metadata.internal_messages;
  }

  private getInternalMessagesLength() {
    const internal_messages = this.getInternalMessages();
    return internal_messages?.length ?? 0;
  }

  private getLastStep() {
    const internal_messages = this.getInternalMessages();
    if (!internal_messages || internal_messages.length === 0) return null;
    return internal_messages[internal_messages.length - 1];
  }

  public getLastStepTitle() {
    const lastStep = this.getLastStep();
    if (!lastStep) return 'Gedanken';

    return this.stepTitle(lastStep);
  }

  public stepTitle(step: LuxChatAiInternalMessage): string {
    if (step.type === 'content') {
      return this.getInternalMessagesLength() - 1 + ' Schritte abgeschlossen.';
    } else if (step.type === 'reasoning') {
      if (step._timeTook) {
        const timeTookInSeconds = Math.floor((step._timeTook / 1000.0) * 10) / 10;
        return 'Denke ' + timeTookInSeconds + 's nach ...';
      } else {
        return 'Gedanken';
      }
    } else if (step.type === 'tool_result') {
      const name = step.name ?? 'Unknown-Tool';
      return step.status === 'error' ? 'Fehler bei ' + name : 'Ergebnis von ' + name;
    } else if (step.type === 'tool_call') {
      const name = step.name ?? 'Unknown-Tool';
      return 'Rufe ' + name + ' auf ...';
    } else if (step.type === 'compaction') {
      return 'Verlauf zusammengefasst';
    } else if (step.type === 'error') {
      return 'Fehler bei der Antwort';
    }
    return '>> ' + step.type;
  }

  public viewExpanded() {
    const lastMessage = this.getLastStep();
    if (!lastMessage) return true;
    return lastMessage.type !== 'content';
  }
}
