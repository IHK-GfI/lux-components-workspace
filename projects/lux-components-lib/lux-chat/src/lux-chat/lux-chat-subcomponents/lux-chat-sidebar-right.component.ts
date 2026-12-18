import { CommonModule } from '@angular/common';
import { AfterContentInit, Component, contentChild, TemplateRef, viewChild } from '@angular/core';
import { LuxUtil } from '@ihk-gfi/lux-components';

@Component({
  selector: 'lux-chat-sidebar-right',
  imports: [CommonModule],
  template:
    '<ng-template let-item #core><ng-container *ngTemplateOutlet="sidebarTemplateRef() ?? null; context: { $implicit: item }"></ng-container></ng-template>'
})
export class LuxChatSidebarRightComponent implements AfterContentInit {
  public templateRef = viewChild.required<TemplateRef<any>>('core');
  public sidebarTemplateRef = contentChild(TemplateRef);

  ngAfterContentInit() {
    LuxUtil.assertNonNull(
      `sidebarTemplateRef (missing <ng-template></ng-template> in <lux-chat-sidebar-right>)`,
      this.sidebarTemplateRef()
    );
  }
}
