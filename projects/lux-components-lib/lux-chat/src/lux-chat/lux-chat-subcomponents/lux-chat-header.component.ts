import { CommonModule } from '@angular/common';
import { AfterContentInit, Component, contentChild, TemplateRef, viewChild } from '@angular/core';
import { LuxUtil } from '@ihk-gfi/lux-components';

@Component({
  selector: 'lux-chat-header',
  imports: [CommonModule],
  template:
    '<ng-template let-item #core><ng-container *ngTemplateOutlet="headerTemplateRef() ?? null; context: { $implicit: item }"></ng-container></ng-template>'
})
export class LuxChatHeaderComponent implements AfterContentInit {
  public templateRef = viewChild.required<TemplateRef<any>>('core');
  public headerTemplateRef = contentChild(TemplateRef);

  ngAfterContentInit() {
    LuxUtil.assertNonNull(`headerTemplateRef (missing <ng-template></ng-template> in <lux-chat-header>)`, this.headerTemplateRef());
  }
}
