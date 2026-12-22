import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import {
  Exercise,
  ExercisePatch,
  FavoritePace,
  HyroxRace,
  HyroxTest,
  LiftRecord,
  NewExercise,
  NewFavoritePace,
  NewHyroxRace,
  NewHyroxTest,
  NewLiftRecord,
  NewRunTest,
  RacePatch,
  RunTest,
} from '../models';
import { SyncService } from '../services/sync.service';
import { demoData } from './demo-data';
import { TrainingRepository, Undo } from './training-repository';

const clone = <T>(v: T): T => structuredClone(v);
const tick = () => new Promise<void>((r) => setTimeout(r, 0));
const byCreated = <T extends { createdAt: string }>(a: T, b: T) =>
  a.createdAt.localeCompare(b.createdAt);
const byDateDesc = <T extends { date: string }>(a: T, b: T) => b.date.localeCompare(a.date);

/**
 * Backend en memoria con la misma semántica que Firestore (escrituras asíncronas, notificaciones a
 * los suscriptores y mismo orden). Se usa en la demo, los tests unitarios y los E2E.
 */
@Injectable()
export class MemoryTrainingRepository extends TrainingRepository {
  private readonly sync = inject(SyncService);
  private readonly exercises$: BehaviorSubject<Exercise[]>;
  private readonly hyrox$: BehaviorSubject<HyroxTest[]>;
  private readonly runTests$: BehaviorSubject<RunTest[]>;
  private readonly races$: BehaviorSubject<HyroxRace[]>;
  private readonly paces$: BehaviorSubject<FavoritePace[]>;
  private readonly records = new Map<string, BehaviorSubject<LiftRecord[]>>();
  private seq = 0;

  constructor() {
    super();
    const data = demoData();
    this.exercises$ = new BehaviorSubject(data.exercises);
    this.hyrox$ = new BehaviorSubject(data.hyrox);
    this.runTests$ = new BehaviorSubject(data.runTests);
    this.races$ = new BehaviorSubject(data.races);
    this.paces$ = new BehaviorSubject(data.paces);
    for (const [id, list] of Object.entries(data.records))
      this.records.set(id, new BehaviorSubject(list));
  }

  private newId = () => `m${++this.seq}`;

  private recordsOf(exerciseId: string): BehaviorSubject<LiftRecord[]> {
    let s = this.records.get(exerciseId);
    if (!s) this.records.set(exerciseId, (s = new BehaviorSubject<LiftRecord[]>([])));
    return s;
  }

  private watch<T>(s: BehaviorSubject<T[]>, sort: (a: T, b: T) => number): Observable<T[]> {
    return new Observable<T[]>((sub) =>
      s.subscribe((v) => queueMicrotask(() => sub.next(clone(v).sort(sort)))),
    );
  }

  watchExercises = () => this.watch(this.exercises$, byCreated);
  watchRecords = (exerciseId: string) => this.watch(this.recordsOf(exerciseId), byDateDesc);
  watchHyrox = () => this.watch(this.hyrox$, byDateDesc);
  watchRunTests = () => this.watch(this.runTests$, byDateDesc);
  watchRaces = () => this.watch(this.races$, byDateDesc);
  watchPaces = () => this.watch(this.paces$, byCreated);

  // ── Escrituras ──

  /** Aplica un cambio; sin conexión queda por subir hasta que vuelve, como en Firestore */
  private async write(change: () => void): Promise<void> {
    await tick();
    change();
    if (!this.sync.online()) this.sync.track(this.sync.whenOnline());
  }

  private async add<T extends { id: string }>(
    s: BehaviorSubject<T[]>,
    data: Omit<T, 'id'>,
  ): Promise<string> {
    const id = this.newId();
    await this.write(() => s.next([...s.value, { ...clone(data), id } as T]));
    return id;
  }

  private update<T extends { id: string }>(
    s: BehaviorSubject<T[]>,
    id: string,
    data: Partial<Omit<T, 'id'>>,
  ): Promise<void> {
    return this.write(() => {
      if (!s.value.some((x) => x.id === id)) throw new Error('El documento no existe');
      s.next(s.value.map((x) => (x.id === id ? { ...x, ...clone(data) } : x)));
    });
  }

  private async remove<T extends { id: string }>(
    s: BehaviorSubject<T[]>,
    id: string,
  ): Promise<Undo> {
    const old = s.value.find((x) => x.id === id);
    await this.write(() => s.next(s.value.filter((x) => x.id !== id)));
    return () => this.write(() => old && s.next([...s.value, old]));
  }

  addExercise = (data: NewExercise) => this.add(this.exercises$, data);
  updateExercise = (id: string, { name, category }: ExercisePatch) =>
    this.update(this.exercises$, id, { name, category });

  async deleteExercise(id: string): Promise<Undo> {
    const records = this.recordsOf(id);
    const old = records.value;
    const undo = await this.remove(this.exercises$, id);
    records.next([]);
    return () => {
      records.next(old);
      return undo();
    };
  }

  addRecord = (exerciseId: string, data: NewLiftRecord) =>
    this.add(this.recordsOf(exerciseId), data);
  updateRecord = (exerciseId: string, recordId: string, data: NewLiftRecord) =>
    this.update(this.recordsOf(exerciseId), recordId, data);
  deleteRecord = (exerciseId: string, recordId: string) =>
    this.remove(this.recordsOf(exerciseId), recordId);

  addHyrox = (data: NewHyroxTest) => this.add(this.hyrox$, data);
  updateHyrox = (id: string, data: NewHyroxTest) => this.update(this.hyrox$, id, data);
  deleteHyrox = (id: string) => this.remove(this.hyrox$, id);

  addRunTest = (data: NewRunTest) => this.add(this.runTests$, data);
  updateRunTest = (id: string, data: NewRunTest) => this.update(this.runTests$, id, data);
  deleteRunTest = (id: string) => this.remove(this.runTests$, id);

  addRace = (data: NewHyroxRace) => this.add(this.races$, data);
  updateRace = (id: string, data: RacePatch) => this.update(this.races$, id, data);
  deleteRace = (id: string) => this.remove(this.races$, id);

  addPace = (data: NewFavoritePace) => this.add(this.paces$, data);
  deletePace = (id: string) => this.remove(this.paces$, id);
}
