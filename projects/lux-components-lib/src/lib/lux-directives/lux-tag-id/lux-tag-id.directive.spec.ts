import { describe, it, beforeEach, expect, vi } from 'vitest';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LuxLinkComponent } from '../../lux-action/lux-link/lux-link.component';
import { LuxComponentsConfigService } from '../../lux-components-config/lux-components-config.service';
import { LuxTagIdDirective } from './lux-tag-id.directive';

describe('LuxTagIdDirective', () => {
  let fixture: ComponentFixture<MockComponent>;
  let mockComp: MockComponent;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: LuxComponentsConfigService,
          useClass: MockConfigService
        },
        provideRouter([])
      ]
    }).compileComponents();
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(MockComponent);
    mockComp = fixture.componentInstance;
  });

  it('Sollte die Tag-ID generieren', () => {
    const spy = vi.spyOn(console, 'warn').mockReturnValue(undefined);
    mockComp.tagId.set('tagid-demo');
    fixture.detectChanges();

    const tagId = fixture.debugElement.query(By.css('lux-component[data-luxtagid="lux-component#tagid-demo"]'));
    expect(tagId).not.toBeNull();
    expect(spy).toHaveBeenCalledTimes(0);
  });

  it('Sollte die Tag-ID eines lux-link ohne luxTagId aus dem gebundenen Label bilden', () => {
    const spy = vi.spyOn(console, 'warn').mockReturnValue(undefined);
    const linkFixture = TestBed.createComponent(MockLinkComponent);
    linkFixture.detectChanges();

    const link = linkFixture.debugElement.query(By.css('lux-link'));
    expect(link.nativeElement.getAttribute('data-luxtagid')).toEqual('impressum');
    expect(spy).toHaveBeenCalledTimes(0);
  });
});

@Component({
  selector: 'lux-mock-link-component',
  template: ` <lux-link [luxLabel]="label()" /> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxLinkComponent]
})
class MockLinkComponent {
  readonly label = signal('Impressum');
}

@Component({
  selector: 'lux-mock-component',
  template: ` <lux-component luxTagIdHandler [luxTagId]="tagId()"></lux-component> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LuxTagIdDirective]
})
class MockComponent {
  readonly tagId = signal<string | undefined>(undefined);
}

@Component({
  selector: 'lux-component',
  template: ` <ng-content></ng-content> `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: []
})
class MockLuxComponent {}

class MockConfigService {
  config = of({
    generateLuxTagIds: true
  });

  isLabelUppercaseForSelector() {
    return false;
  }
}
