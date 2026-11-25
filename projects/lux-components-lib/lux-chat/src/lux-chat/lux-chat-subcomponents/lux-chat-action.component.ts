import { CommonModule } from '@angular/common';
import { AfterContentInit, Component, contentChild, TemplateRef, viewChild } from '@angular/core';
import { LuxUtil } from '@ihk-gfi/lux-components';

@Component({
  selector: 'lux-chat-action',
  imports: [CommonModule],
  template:
    '<ng-template let-item #core><ng-container *ngTemplateOutlet="actionTemplateRef() ?? null; context: { $implicit: item }"></ng-container></ng-template>'
})
export class LuxChatActionComponent implements AfterContentInit {
  public templateRef = viewChild.required<TemplateRef<any>>('core');
  public actionTemplateRef = contentChild(TemplateRef);

  ngAfterContentInit() {
    LuxUtil.assertNonNull(`actionTemplateRef (missing <ng-template></ng-template> in <lux-chat-action>)`, this.actionTemplateRef());
  }
}
