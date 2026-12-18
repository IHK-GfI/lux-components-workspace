import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { LuxChatMessageData } from '@ihk-gfi/lux-components/lux-chat';
import { LuxMarkdownComponent } from '@ihk-gfi/lux-components/lux-markdown';
import { LuxSanitizeConfig } from '@ihk-gfi/lux-components/lux-html';

@Component({
  selector: 'lux-chat-ai-step-viewer',
  standalone: true,
  imports: [CommonModule, LuxMarkdownComponent],
  templateUrl: './lux-chat-ai-step-viewer.component.html'
})
export class LuxChatAiStepViewerComponent {
  public sanitizeConfig: LuxSanitizeConfig = {
    forbiddenTags: ['code', 'pre'],
    addAllowedAttrs: ['target', 'rel']
  };

  public luxMessageData = input<LuxChatMessageData>();
  public canOpenSteps = input<boolean>();
  public canViewStepReasoning = input<boolean>();
  public canViewStepMetadata = input<boolean>();

  public canOpenStep(msg: any) {
    const step_type = msg.step_type;

    if (step_type === 'reasoning') {
      return this.canViewStepReasoning();
    } else if (step_type === 'tool_result') {
      return this.canViewStepMetadata();
    }

    return false;
  }
}
