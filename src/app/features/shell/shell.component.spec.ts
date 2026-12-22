import { TestBed } from '@angular/core/testing';
import {
  AppCtx,
  answerConfirm,
  clickButton,
  settle,
  setupApp,
  teardownApp,
  textOf,
  waitForData,
} from '../../../testing/feature-harness';
import { AuthGateway } from '../../core/auth/auth-gateway';
import { DownloadService } from '../../core/services/download.service';
import { SyncService } from '../../core/services/sync.service';
import { ShellComponent } from './shell.component';
import { UPLOADING_MS } from './sync-chip.component';

describe('ShellComponent', () => {
  let ctx: AppCtx;
  let el: HTMLElement;
  beforeEach(async () => {
    ctx = setupApp();
    await waitForData(ctx.store);
    el = TestBed.createComponent(ShellComponent).nativeElement;
    document.body.append(el);
    await settle();
  });
  afterEach(() => {
    el.remove();
    teardownApp();
  });

  const chip = () => textOf(el.querySelector('app-sync-chip'));
  const account = () => el.querySelector('app-account');
  const status = () => textOf(account()!.querySelector('.account-sync'));
  const openAccount = () => clickButton(el, 'Atleta Demo');
  const connection = (on: boolean) => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(on);
    window.dispatchEvent(new Event(on ? 'online' : 'offline'));
    TestBed.tick();
  };
  /** Un cambio que se queda sin subir */
  const unsent = () => {
    TestBed.inject(SyncService).track(new Promise<void>(() => undefined));
    TestBed.tick();
  };

  it('says when there is no connection', () => {
    expect(chip()).toBe('');
    connection(false);
    expect(chip()).toBe('Sin conexión');
    connection(true);
    expect(chip()).toBe('');
  });

  it('says that it is uploading only if it takes a while', async () => {
    vi.useFakeTimers();
    let done!: () => void;
    TestBed.inject(SyncService).track(new Promise<void>((r) => (done = r)));
    TestBed.tick();
    vi.advanceTimersByTime(UPLOADING_MS - 1);
    TestBed.tick();
    expect(chip()).toBe('');
    vi.advanceTimersByTime(1);
    TestBed.tick();
    expect(chip()).toBe('Subiendo…');
    done();
    await vi.advanceTimersByTimeAsync(0);
    TestBed.tick();
    expect(chip()).toBe('');
  });

  it('the account: who and whether everything is uploaded; Escape goes back to its button', () => {
    openAccount();
    expect(textOf(account()!.querySelector('.account-who'))).toContain('demo@example.com');
    expect(status()).toBe('Todo guardado en la nube');
    unsent();
    expect(status()).toBe('Subiendo los últimos cambios…');
    connection(false);
    expect(status()).toBe('Sin conexión: hay cambios por subir');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    TestBed.tick();
    expect(account()).toBeNull();
    expect(document.activeElement).toBe(el.querySelector('.account-btn'));
  });

  it('downloads the full copy and each table', () => {
    const save = vi
      .spyOn(TestBed.inject(DownloadService), 'save')
      .mockImplementation(() => undefined);
    openAccount();
    clickButton(account()!, 'Descargar todo');
    const file = save.mock.lastCall![0];
    expect(file.name).toBe('gym-log-2026-10-07.json');
    const copy = JSON.parse(file.content);
    expect(copy.exercises.map((e: { records: unknown[] }) => e.records.length)).toEqual([3, 2, 0]);
    expect([copy.hyrox, copy.runTests, copy.races, copy.paces].map((l) => l.length)).toEqual([
      4, 4, 2, 3,
    ]);
    clickButton(account()!, 'Tests de carrera');
    expect(save.mock.lastCall![0].name).toBe('gym-log-tests-2026-10-07.csv');
  });

  it('signing out with changes still to upload asks first', async () => {
    const auth = TestBed.inject(AuthGateway);
    connection(false);
    unsent();
    openAccount();
    clickButton(account()!, 'Cerrar sesión');
    const asked = await answerConfirm(ctx.confirm, false);
    expect(asked.title).toBe('Hay cambios sin subir');
    expect(auth.user()).not.toBeNull();

    openAccount();
    clickButton(account()!, 'Cerrar sesión');
    await answerConfirm(ctx.confirm, true);
    expect(auth.user()).toBeNull();
  });
});
