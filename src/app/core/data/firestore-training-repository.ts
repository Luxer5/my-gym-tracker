import { Injectable, effect, inject, untracked } from '@angular/core';
import {
  CollectionReference,
  DocumentData,
  DocumentReference,
  Query,
  WriteBatch,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromCache,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  waitForPendingWrites,
  writeBatch,
} from 'firebase/firestore';
import { Observable } from 'rxjs';
import { AuthGateway } from '../auth/auth-gateway';
import { FIRESTORE } from '../firebase';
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
import { toExercise, toFavoritePace, toHyrox, toRace, toRecord, toRunTest } from './normalize';
import { TrainingRepository, Undo } from './training-repository';

/** Máximo de operaciones por lote de Firestore */
const BATCH_LIMIT = 500;

/**
 * Datos del usuario en Firestore:
 * users/{uid}/{exercises/{id}/records, hyrox, runTests, races, paces}
 */
@Injectable()
export class FirestoreTrainingRepository extends TrainingRepository {
  private readonly db = inject(FIRESTORE);
  private readonly auth = inject(AuthGateway);
  private readonly sync = inject(SyncService);

  constructor() {
    super();
    // Lo que quedó por subir la última vez que se usó la app también cuenta como pendiente
    effect(() => {
      if (this.auth.user()) untracked(() => this.sync.track(waitForPendingWrites(this.db)));
    });
  }

  // ── Rutas (siempre con el uid de la sesión) ──
  private exercisesCol = () => collection(this.db, 'users', this.auth.uid(), 'exercises');
  private exerciseDoc = (id: string) => doc(this.db, 'users', this.auth.uid(), 'exercises', id);
  private recordsCol = (exId: string) =>
    collection(this.db, 'users', this.auth.uid(), 'exercises', exId, 'records');
  private recordDoc = (exId: string, recId: string) =>
    doc(this.db, 'users', this.auth.uid(), 'exercises', exId, 'records', recId);
  private hyroxCol = () => collection(this.db, 'users', this.auth.uid(), 'hyrox');
  private hyroxDoc = (id: string) => doc(this.db, 'users', this.auth.uid(), 'hyrox', id);
  private runTestsCol = () => collection(this.db, 'users', this.auth.uid(), 'runTests');
  private runTestDoc = (id: string) => doc(this.db, 'users', this.auth.uid(), 'runTests', id);
  private racesCol = () => collection(this.db, 'users', this.auth.uid(), 'races');
  private raceDoc = (id: string) => doc(this.db, 'users', this.auth.uid(), 'races', id);
  private pacesCol = () => collection(this.db, 'users', this.auth.uid(), 'paces');
  private paceDoc = (id: string) => doc(this.db, 'users', this.auth.uid(), 'paces', id);

  private watch<T>(
    q: Query<DocumentData>,
    map: (d: DocumentData & { id: string }) => T,
  ): Observable<T[]> {
    return new Observable<T[]>((sub) =>
      onSnapshot(
        q,
        (snap) => sub.next(snap.docs.map((d) => map({ id: d.id, ...d.data() }))),
        (err) => sub.error(err),
      ),
    );
  }

  watchExercises = (): Observable<Exercise[]> =>
    this.watch(query(this.exercisesCol(), orderBy('createdAt')), toExercise);

  watchRecords = (exerciseId: string): Observable<LiftRecord[]> =>
    this.watch(query(this.recordsCol(exerciseId), orderBy('date', 'desc')), toRecord);

  watchHyrox = (): Observable<HyroxTest[]> =>
    this.watch(query(this.hyroxCol(), orderBy('date', 'desc')), toHyrox);

  watchRunTests = (): Observable<RunTest[]> =>
    this.watch(query(this.runTestsCol(), orderBy('date', 'desc')), toRunTest);

  watchRaces = (): Observable<HyroxRace[]> =>
    this.watch(query(this.racesCol(), orderBy('date', 'desc')), toRace);

  watchPaces = (): Observable<FavoritePace[]> =>
    this.watch(query(this.pacesCol(), orderBy('createdAt')), toFavoritePace);

  // ── Escrituras ──
  // El id se elige aquí (no lo da el servidor) y se espera lo justo a que confirme: ver SyncService

  private async add(col: CollectionReference, data: DocumentData): Promise<string> {
    const ref = doc(col);
    await this.sync.settle(setDoc(ref, data));
    return ref.id;
  }

  private update(ref: DocumentReference, data: DocumentData): Promise<void> {
    return this.sync.settle(updateDoc(ref, data));
  }

  /** Borra un documento y devuelve cómo recuperarlo, tal como estaba guardado */
  private async remove(ref: DocumentReference): Promise<Undo> {
    // Está en pantalla, así que está en la copia del dispositivo: no hace falta ir al servidor
    const old = (await getDocFromCache(ref).catch(() => getDoc(ref))).data();
    await this.sync.settle(deleteDoc(ref));
    return async () => {
      if (old) await this.sync.settle(setDoc(ref, old));
    };
  }

  /** Muchas operaciones, en los lotes que admite Firestore */
  private async inBatches<T>(list: readonly T[], op: (b: WriteBatch, x: T) => void): Promise<void> {
    for (let i = 0; i < list.length; i += BATCH_LIMIT) {
      const batch = writeBatch(this.db);
      list.slice(i, i + BATCH_LIMIT).forEach((x) => op(batch, x));
      await this.sync.settle(batch.commit());
    }
  }

  addExercise = (data: NewExercise) => this.add(this.exercisesCol(), data);
  updateExercise = (id: string, patch: ExercisePatch) =>
    this.update(this.exerciseDoc(id), { name: patch.name, category: patch.category });

  async deleteExercise(id: string): Promise<Undo> {
    // Firestore no borra las subcolecciones: primero los registros, luego el ejercicio
    const [exercise, records] = await Promise.all([
      getDoc(this.exerciseDoc(id)),
      getDocs(this.recordsCol(id)),
    ]);
    const old = [...records.docs, exercise].map((d) => ({ ref: d.ref, data: d.data() }));
    await this.inBatches(old, (b, d) => b.delete(d.ref));
    return () =>
      this.inBatches(old, (b, d) => {
        if (d.data) b.set(d.ref, d.data);
      });
  }

  addRecord = (exerciseId: string, data: NewLiftRecord) =>
    this.add(this.recordsCol(exerciseId), data);
  updateRecord = (exerciseId: string, recordId: string, data: NewLiftRecord) =>
    this.update(this.recordDoc(exerciseId, recordId), data);
  deleteRecord = (exerciseId: string, recordId: string) =>
    this.remove(this.recordDoc(exerciseId, recordId));

  addHyrox = (data: NewHyroxTest) => this.add(this.hyroxCol(), data);
  updateHyrox = (id: string, data: NewHyroxTest) => this.update(this.hyroxDoc(id), data);
  deleteHyrox = (id: string) => this.remove(this.hyroxDoc(id));

  addRunTest = (data: NewRunTest) => this.add(this.runTestsCol(), data);
  updateRunTest = (id: string, data: NewRunTest) => this.update(this.runTestDoc(id), data);
  deleteRunTest = (id: string) => this.remove(this.runTestDoc(id));

  addRace = (data: NewHyroxRace) => this.add(this.racesCol(), data);
  updateRace = (id: string, data: RacePatch) => this.update(this.raceDoc(id), data);
  deleteRace = (id: string) => this.remove(this.raceDoc(id));

  addPace = (data: NewFavoritePace) => this.add(this.pacesCol(), data);
  deletePace = (id: string) => this.remove(this.paceDoc(id));
}
