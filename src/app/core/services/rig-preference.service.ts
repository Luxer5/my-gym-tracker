import { Injectable, signal } from '@angular/core';
import { ExerciseWithRecords } from '../models';
import { RIGS, Rig, guessRig } from '../../domain/plates';

const KEY = 'gymlog.rigs';

function load(): Record<string, Rig> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    if (!raw || typeof raw !== 'object') return {};
    return Object.fromEntries(
      Object.entries(raw).filter((e): e is [string, Rig] => RIGS.includes(e[1] as Rig)),
    );
  } catch {
    return {};
  }
}

/**
 * Con qué se carga cada ejercicio (barra de 20, de 15, discos sueltos o mancuernas). Se deduce del
 * nombre y se puede cambiar; la elección se guarda en este dispositivo, no en Firestore: solo
 * afecta a cómo se dibuja y se redondea el peso, no a los registros.
 */
@Injectable({ providedIn: 'root' })
export class RigPreferenceService {
  private readonly chosen = signal(load());

  rigOf(ex: ExerciseWithRecords): Rig {
    return this.chosen()[ex.id] ?? guessRig(ex);
  }

  choose(exerciseId: string, rig: Rig): void {
    this.chosen.update((all) => ({ ...all, [exerciseId]: rig }));
    try {
      localStorage.setItem(KEY, JSON.stringify(this.chosen()));
    } catch {
      /* sin almacenamiento: la elección dura lo que la sesión */
    }
  }
}
