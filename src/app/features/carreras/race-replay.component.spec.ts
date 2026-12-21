import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { HyroxRace } from '../../core/models';
import { demoData } from '../../core/data/demo-data';
import { rowText, textOf } from '../../../testing/feature-harness';
import { RaceReplayComponent } from './race-replay.component';

describe('RaceReplayComponent', () => {
  let fixture: ComponentFixture<RaceReplayComponent>;
  let el: HTMLElement;
  const races: HyroxRace[] = demoData().races;
  const madrid = races.find((r) => r.event === 'HYROX Madrid')!;
  const valencia = races.find((r) => r.event === 'HYROX Valencia')!;

  /** Fotogramas a mano: cada `tick(ms)` pinta uno, `ms` después del anterior (Angular también los usa) */
  const frames = new Map<number, FrameRequestCallback>();
  let lastId: number;
  let now: number;
  const tick = (ms: number) => {
    const pending = [...frames.values()];
    frames.clear();
    now += ms;
    for (const cb of pending) cb(now);
    TestBed.tick();
  };

  const open = (inputs: { other?: HyroxRace; hold?: boolean; reduced?: boolean } = {}) => {
    frames.clear();
    lastId = 0;
    now = 1000;
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({ matches: !!inputs.reduced })),
    );
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.set(++lastId, cb);
      return lastId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    fixture = TestBed.createComponent(RaceReplayComponent);
    fixture.componentRef.setInput('race', madrid);
    fixture.componentRef.setInput('other', inputs.other ?? null);
    fixture.componentRef.setInput('hold', inputs.hold ?? false);
    el = fixture.nativeElement;
    TestBed.tick();
  };
  afterEach(() => vi.unstubAllGlobals());

  const clock = () => textOf(el.querySelector('.replay-clock'));
  const where = () => [...el.querySelectorAll('.replay-where')].map((p) => textOf(p));
  const button = () => el.querySelector<HTMLButtonElement>('.replay-play')!;
  const range = () => el.querySelector<HTMLInputElement>('.replay-range')!;
  const scrub = (value: number) => {
    range().value = String(value);
    range().dispatchEvent(new Event('input'));
    TestBed.tick();
  };

  it('plays on its own from the start to the official time', () => {
    open({ other: valencia });
    expect(clock()).toBe('0:00');
    expect(textOf(button())).toBe('Pausar');
    tick(16); // el primero solo pone el reloj en marcha
    for (let i = 0; i < 22; i++) tick(250); // la mitad de los 11 s
    expect(clock()).toBe('40:37');
    for (let i = 0; i < 22; i++) tick(250);
    expect(clock()).toBe('1:21:15');
    expect(where()).toEqual(['Madrid: meta', 'Valencia iba por: Wall Balls']);
    expect(textOf(el.querySelector('.replay-lead'))).toBe('6:05 de ventaja');
    expect(textOf(button())).toBe('Repetir la carrera');
    tick(250);
    expect(clock()).toBe('1:21:15');
  });

  it('pause and go on from the same point; a long stop does not make it jump', () => {
    open();
    tick(16);
    for (let i = 0; i < 4; i++) tick(250);
    const at = clock();
    button().click();
    TestBed.tick();
    expect(textOf(button())).toBe('Seguir');
    tick(250);
    expect(clock()).toBe(at);
    button().click();
    TestBed.tick();
    tick(60_000);
    expect(clock()).toBe(at);
    tick(60_000); // como mucho avanza lo de un cuarto de segundo
    expect(clock()).toBe('9:14');
  });

  it('dragging the line goes to any point, and says it', () => {
    open({ other: valencia });
    scrub(0);
    expect(clock()).toBe('0:00');
    scrub(2);
    expect(textOf(button())).toBe('Seguir');
    expect(where()[0]).toBe('Madrid: kilómetro 2');
    expect(range().getAttribute('aria-valuetext')).toMatch(
      /^9:\d\d, kilómetro 2, 0:\d\d de ventaja sobre Valencia$/,
    );
    scrub(16);
    expect(clock()).toBe('1:21:15');
  });

  it('stays where it was when the data arrives again from Firestore', () => {
    open({ other: valencia });
    scrub(8);
    const at = clock();
    expect(at).not.toBe('1:21:15');
    fixture.componentRef.setInput('race', structuredClone(madrid));
    fixture.componentRef.setInput('other', structuredClone(valencia));
    TestBed.tick();
    expect(clock()).toBe(at);
    expect(textOf(button())).toBe('Seguir');
  });

  it('with reduced motion it shows the end, without playing', () => {
    open({ reduced: true });
    expect(clock()).toBe('1:21:15');
    tick(250);
    expect(clock()).toBe('1:21:15');
    expect(textOf(button())).toBe('Repetir la carrera');
  });

  it('waits while the new best time is being celebrated', () => {
    open({ hold: true });
    expect(clock()).toBe('1:21:15');
    fixture.componentRef.setInput('hold', false);
    TestBed.tick();
    expect(clock()).toBe('0:00');
    expect(textOf(button())).toBe('Pausar');
  });

  it('bars and table: alone, or against another race', () => {
    open();
    const rows = () => [...el.querySelectorAll('#race-splits-table tbody tr')].map(rowText);
    expect(el.querySelectorAll('.replay-col')).toHaveLength(16);
    expect(el.querySelector('.replay-ghost')).toBeNull();
    expect(rows()).toHaveLength(18);
    expect(rows()[0]).toBe('Running 1 4:22');
    expect(rows().at(-1)).toBe('Total 1:21:15');

    fixture.componentRef.setInput('other', valencia);
    TestBed.tick();
    expect(el.querySelectorAll('.replay-ghost')).toHaveLength(16);
    expect(rows()[1]).toBe('SkiErg 4:22 4:32 −0:10');
    expect(rows().at(-1)).toBe('Total 1:21:15 1:27:20 −6:05');
  });
});
