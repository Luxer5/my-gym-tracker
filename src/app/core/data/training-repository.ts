import { Observable } from 'rxjs';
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

/** Deshace un borrado: devuelve los documentos tal como estaban, con su mismo id */
export type Undo = () => Promise<void>;

/**
 * Acceso a los datos del usuario con sesión iniciada (users/{uid}/…). Sin conexión se puede leer y
 * escribir igual: los cambios quedan en el dispositivo y se suben después (SyncService).
 * Implementaciones: Firestore (producción) y memoria (demo, tests y E2E).
 */
export abstract class TrainingRepository {
  // ── Suscripciones en tiempo real ──
  /** Ejercicios por fecha de alta (sin sus registros) */
  abstract watchExercises(): Observable<Exercise[]>;
  /** Registros de un ejercicio, del más reciente al más antiguo */
  abstract watchRecords(exerciseId: string): Observable<LiftRecord[]>;
  /** Tests Hyrox, del más reciente al más antiguo */
  abstract watchHyrox(): Observable<HyroxTest[]>;
  /** Tests de carrera (VAM, Jim Vance), del más reciente al más antiguo */
  abstract watchRunTests(): Observable<RunTest[]>;
  /** Carreras HYROX, de la más reciente a la más antigua */
  abstract watchRaces(): Observable<HyroxRace[]>;
  /** Ritmos favoritos, por fecha de alta */
  abstract watchPaces(): Observable<FavoritePace[]>;

  // ── Ejercicios y sus registros ──
  abstract addExercise(data: NewExercise): Promise<string>;
  /** Cambia el nombre o la categoría; los registros no se tocan */
  abstract updateExercise(id: string, patch: ExercisePatch): Promise<void>;
  /** Borra el ejercicio y todos sus registros */
  abstract deleteExercise(id: string): Promise<Undo>;
  abstract addRecord(exerciseId: string, data: NewLiftRecord): Promise<string>;
  abstract updateRecord(exerciseId: string, recordId: string, data: NewLiftRecord): Promise<void>;
  abstract deleteRecord(exerciseId: string, recordId: string): Promise<Undo>;

  // ── Hyrox ──
  abstract addHyrox(data: NewHyroxTest): Promise<string>;
  abstract updateHyrox(id: string, data: NewHyroxTest): Promise<void>;
  abstract deleteHyrox(id: string): Promise<Undo>;
  abstract addRunTest(data: NewRunTest): Promise<string>;
  abstract updateRunTest(id: string, data: NewRunTest): Promise<void>;
  abstract deleteRunTest(id: string): Promise<Undo>;

  // ── Carreras ──
  abstract addRace(data: NewHyroxRace): Promise<string>;
  abstract updateRace(id: string, data: RacePatch): Promise<void>;
  abstract deleteRace(id: string): Promise<Undo>;

  // ── Ritmos favoritos ──
  abstract addPace(data: NewFavoritePace): Promise<string>;
  abstract deletePace(id: string): Promise<Undo>;
}
