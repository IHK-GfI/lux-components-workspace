import {
  afterNextRender,
  ApplicationRef,
  Component,
  computed,
  contentChild,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild
} from '@angular/core';
import { LuxChatData } from './lux-chat-data';
import { LuxChatMessageData } from './lux-chat-message-data';
import { LuxChatController } from './lux-chat-controller';
import { CommonModule } from '@angular/common';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import {
  LuxDividerComponent,
  LuxTextareaAcComponent,
  LuxAriaLabelDirective,
  LuxButtonComponent,
  LuxAutofocusDirective
} from '@ihk-gfi/lux-components';
import { LuxChatRelativeUntilTimestamp } from './lux-chat-relative-until-timestamp.pipe';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { LuxChatEntryComponent } from './lux-chat-subcomponents/lux-chat-entry.component';
import { LuxChatHeaderComponent } from './lux-chat-subcomponents/lux-chat-header.component';
import { LuxChatActionComponent } from './lux-chat-subcomponents/lux-chat-action.component';
import { LuxChatSidebarLeftComponent } from './lux-chat-subcomponents/lux-chat-sidebar-left.component';
import { LuxChatSidebarRightComponent } from './lux-chat-subcomponents/lux-chat-sidebar-right.component';

const HEADER_SHOW_TIME_OFFSET = 1000 * 60 * 10;
const DAY_IN_MILLIS = 1000 * 60 * 60 * 24;

export type LuxChatScrollMode = 'bottom' | 'noscroll' | 'anchor-last-message';

@Component({
  selector: 'lux-chat',
  providers: [{ provide: LuxChatController, useExisting: LuxChatComponent }],
  imports: [
    CommonModule,
    LuxButtonComponent,
    LuxDividerComponent,
    LuxTextareaAcComponent,
    LuxAriaLabelDirective,
    TranslocoPipe,
    LuxChatRelativeUntilTimestamp,
    LuxAutofocusDirective
  ],
  templateUrl: './lux-chat.component.html'
})
export class LuxChatComponent extends LuxChatController {
  private tService = inject(TranslocoService);
  private appRef = inject(ApplicationRef);
  private destroyRef = inject(DestroyRef);
  private pendingAnchorScroll = false;
  private userMessageCountBeforeSend = 0;

  public luxChatData = input<LuxChatData>();
  public luxChatUserName = input<string>();
  public chatPopupMode = model<boolean>();
  public luxAutoFocus = input<boolean>(false);
  public luxScrollMode = input<LuxChatScrollMode>('bottom');

  public chatInput = '';

  public chatBase = viewChild<ElementRef>('chatBase');
  public spacerElement = viewChild<ElementRef>('spacerElement');

  public luxChatOutput = output<string>();
  public chatClose = output<void>();
  public chatFullscreen = output<boolean>();
  public _chatFullscreen = false;
  public scrollSpacerHeight = signal<number>(0);

  public luxChatHeaderComponent = contentChild(LuxChatHeaderComponent);
  public luxChatEntryComponent = contentChild(LuxChatEntryComponent);
  public luxChatActionComponent = contentChild(LuxChatActionComponent);
  public luxChatSidebarLeftComponent = contentChild(LuxChatSidebarLeftComponent);
  public luxChatSidebarRightComponent = contentChild(LuxChatSidebarRightComponent);

  public locale = 'de-DE';

  constructor() {
    super();

    this.tService.langChanges$.pipe(takeUntilDestroyed()).subscribe((lang) => {
      this.locale = this.parseMatLocale(lang);
    });

    //Init Chat Data with username
    effect(() => {
      const _chatData = this.luxChatData();
      const _userName = this.luxChatUserName();

      if (!_chatData?.messages) return;

      for (const message of _chatData.messages) {
        message.metadata['_isUser'] = message.user === _userName;
      }
    });

    //Init Chat Data for time splits
    effect((onCleanup) => {
      const _chatData = this.luxChatData();
      if (!_chatData) return;

      const subscription = _chatData.messageAddedEvents.subscribe((message) => {
        message.metadata['_isUser'] = message.user === this.luxChatUserName();

        const _innerChatData = this.luxChatData();
        if (!_innerChatData) return;

        this.updateTimeSplits(message, _innerChatData.messages.length - 1);
      });
      onCleanup(() => subscription.unsubscribe());

      for (let index = 0; index < _chatData.messages.length; index++) {
        const message = _chatData.messages[index];
        this.updateTimeSplits(message, index);
      }

      // Waits for the new user message, so the anchor scroll must not be overridden.
      if (!this.pendingAnchorScroll && this.luxScrollMode() !== 'noscroll') {
        this.scrollSpacerHeight.set(0);
        this.scrollToBottom();
      }
    });

    //When scroll mode anchors to last message we need to observe the changes made to the element so we can calculate the spacerHeight
    afterNextRender(() => {
      const container = this.chatBase()?.nativeElement as HTMLElement | undefined;
      if (!container) return;

      let frame = 0;
      const observer = new MutationObserver(() => {
        if (this.luxScrollMode() !== 'anchor-last-message') return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          if (this.pendingAnchorScroll && this.scrollToLastMessage()) {
            this.pendingAnchorScroll = false;
          } else {
            this.updateSpacerHeight();
          }
        });
      });
      observer.observe(container, { childList: true, subtree: true, characterData: true });

      this.destroyRef.onDestroy(() => {
        observer.disconnect();
        cancelAnimationFrame(frame);
      });
    });
  }

  public checkShowDateSplit(item: LuxChatMessageData, index: number): boolean {
    //No message previously
    if (index <= 0) return true;

    //Previous message
    const prevItem = this.luxChatData()?.messages[index - 1];

    if (!prevItem) return true;

    //Prev Entry was more than a day ago
    return this.calcDiff(prevItem.time, item.time) >= 1;
  }

  private calcDiff(a: Date, b: Date) {
    const utc1 = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const utc2 = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());

    return Math.floor((utc2 - utc1) / DAY_IN_MILLIS);
  }

  public checkShowEntryHeaderTime(item: LuxChatMessageData, index: number): boolean {
    //No message previously
    if (index <= 0) return true;

    //Previous message
    const prevItem = this.luxChatData()?.messages[index - 1];

    if (!prevItem) return true;

    //Time difference is greater than [10 minutes]
    if (item.time.getTime() > prevItem.time.getTime() + HEADER_SHOW_TIME_OFFSET) return true;

    //Users are different
    return prevItem.user !== item.user;
  }

  public onChatEntered(event: Event): void {
    //Prevent Enter key from being processed
    event.preventDefault();

    this.onChatEnterButtonPressed();
  }

  public onChatEnterButtonPressed(): void {
    this.userMessageCountBeforeSend = this.chatBase()?.nativeElement.querySelectorAll('.lux-chat-entry-container-right').length ?? 0;

    this.luxChatOutput.emit(this.chatInput);

    this.chatInput = '';

    if (this.luxScrollMode() === 'bottom') {
      this.scrollToBottom();
    } else if (this.luxScrollMode() === 'anchor-last-message') {
      this.pendingAnchorScroll = true;

      // The new user message may be added later (e.g. after an async chat creation),
      // in that case the MutationObserver triggers the scroll.
      setTimeout(() => {
        if (this.pendingAnchorScroll && this.scrollToLastMessage()) {
          this.pendingAnchorScroll = false;
        }
      }, 2);
    }
  }

  public onCloseChatClicked(): void {
    this.chatClose.emit();
  }

  public onFullscreenChatClicked(): void {
    this._chatFullscreen = !this._chatFullscreen;
    this.chatFullscreen.emit(this._chatFullscreen);
  }

  public scrollToBottom(): void {
    setTimeout(() => {
      const el = this.chatBase()?.nativeElement;
      if (!el) return;

      el.scrollTo({
        top: el.scrollHeight - el.clientHeight,
        left: 0
      });
    }, 2);
  }

  /**
   * Scrolls the newly sent user message to the top of the chat.
   * @returns true, if the new user message was found and the scroll was executed.
   */
  private scrollToLastMessage(): boolean {
    const chatBaseContainer = this.chatBase()?.nativeElement as HTMLElement | undefined;
    const spacerElement = this.spacerElement()?.nativeElement as HTMLElement | undefined;

    if (!chatBaseContainer || !spacerElement) return false;

    const userMessages = chatBaseContainer.querySelectorAll<HTMLElement>('.lux-chat-entry-container-right');
    if (userMessages.length <= this.userMessageCountBeforeSend) return false;

    const lastUserMessage = userMessages[userMessages.length - 1];
    const paddingTop = parseFloat(getComputedStyle(chatBaseContainer).paddingTop) || 0;

    this.updateSpacerHeight();
    // Render the new spacer height now, otherwise the scrollable area is too small.
    this.appRef.tick();

    const offset = lastUserMessage.getBoundingClientRect().top - chatBaseContainer.getBoundingClientRect().top;
    chatBaseContainer.scrollTo({ top: chatBaseContainer.scrollTop + offset - paddingTop, left: 0 });

    return true;
  }

  private updateSpacerHeight(): void {
    const chatBaseContainer = this.chatBase()?.nativeElement as HTMLElement | undefined;
    const spacerElement = this.spacerElement()?.nativeElement as HTMLElement | undefined;

    if (!chatBaseContainer || !spacerElement) return;

    const userMessages = chatBaseContainer.querySelectorAll<HTMLElement>('.lux-chat-entry-container-right');
    const lastUserMessage = userMessages[userMessages.length - 1];

    if (!lastUserMessage) {
      this.scrollSpacerHeight.set(0);
      return;
    }

    const style = getComputedStyle(chatBaseContainer);
    const paddingTop = parseFloat(style.paddingTop) || 0;
    const paddingBottom = parseFloat(style.paddingBottom) || 0;

    const messageTop = lastUserMessage.getBoundingClientRect().top;
    const spacerTop = spacerElement.getBoundingClientRect().top;

    const contentHeight = spacerTop - messageTop;
    const visibleHeight = chatBaseContainer.clientHeight - paddingTop - paddingBottom;

    this.scrollSpacerHeight.set(Math.max(0, visibleHeight - contentHeight));
  }

  private parseMatLocale(matLocale: string) {
    let locale;

    switch (matLocale) {
      case 'de':
        locale = 'de-DE';
        break;
      case 'en':
        locale = 'en-US';
        break;
      case 'fr':
        locale = 'fr-FR';
        break;
      default:
        locale = matLocale;
    }

    return locale;
  }

  private updateTimeSplits(message: LuxChatMessageData, index: number): void {
    //Show Date split ?
    message.metadata['_showDateSplit'] = this.checkShowDateSplit(message, index);

    //Show Entry Header Time ?
    message.metadata['_showEntryHeaderTime'] = this.checkShowEntryHeaderTime(message, index);
  }
}
