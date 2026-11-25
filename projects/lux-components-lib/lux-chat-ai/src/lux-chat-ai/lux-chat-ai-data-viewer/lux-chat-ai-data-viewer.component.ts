import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';

@Component({
  selector: 'lux-chat-ai-data-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './lux-chat-ai-data-viewer.component.html'
})
export class LuxChatAiDataViewerComponent {
  public summary = input<string>();
  public details = input<string>();
}
