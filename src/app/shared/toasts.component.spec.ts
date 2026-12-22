import { TestBed } from '@angular/core/testing';
import { textOf } from '../../testing/feature-harness';
import { NotifyService } from '../core/services/notify.service';
import { ToastsComponent } from './toasts.component';

describe('ToastsComponent', () => {
  let el: HTMLElement;
  let notify: NotifyService;
  beforeEach(() => {
    vi.useFakeTimers();
    el = TestBed.createComponent(ToastsComponent).nativeElement;
    notify = TestBed.inject(NotifyService);
  });
  afterEach(() => vi.useRealTimers());

  const pass = (ms: number) => {
    vi.advanceTimersByTime(ms);
    TestBed.tick();
  };
  const toasts = () => [...el.querySelectorAll('.toast')].map((t) => textOf(t.children[0]));

  it('a message closes on its own; with a button it stays longer', () => {
    notify.status('Guardado ✓', true);
    notify.status('Eliminado', true, { label: 'Deshacer', run: () => undefined });
    pass(0);
    expect(toasts()).toEqual(['Guardado ✓', 'Eliminado']);
    pass(4000);
    expect(toasts()).toEqual(['Eliminado']);
    pass(5000);
    expect(toasts()).toEqual([]);
  });

  it('its button runs once and closes the message', () => {
    const run = vi.fn();
    notify.status('Eliminado', true, { label: 'Deshacer', run });
    pass(0);
    el.querySelector<HTMLButtonElement>('.toast-action')!.click();
    expect(run).toHaveBeenCalledOnce();
    pass(300);
    expect(toasts()).toEqual([]);
  });

  it('without a duration it stays until it is closed', () => {
    notify.toast('Hay una versión nueva', 'info', 0);
    pass(60_000);
    expect(toasts()).toEqual(['Hay una versión nueva']);
    el.querySelector<HTMLElement>('.toast')!.click();
    pass(300);
    expect(toasts()).toEqual([]);
  });
});
