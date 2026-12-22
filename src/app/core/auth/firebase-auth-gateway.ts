import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { clearIndexedDbPersistence, terminate } from 'firebase/firestore';
import { FIREBASE_AUTH, FIRESTORE } from '../firebase';
import { AppUser } from '../models';
import { SyncService } from '../services/sync.service';
import { AuthGateway } from './auth-gateway';

/** Sesión con Google (Firebase Auth) */
@Injectable()
export class FirebaseAuthGateway extends AuthGateway {
  private readonly auth = inject(FIREBASE_AUTH);
  private readonly db = inject(FIRESTORE);
  private readonly sync = inject(SyncService);
  private readonly location = inject(DOCUMENT).location;
  private readonly _user = signal<AppUser | null | undefined>(undefined);
  readonly user = this._user.asReadonly();
  /** Se ha pulsado «Cerrar sesión» (no es que la sesión haya caducado) */
  private leaving = false;

  constructor() {
    super();
    onAuthStateChanged(this.auth, (u) => {
      const had = !!this._user();
      this._user.set(
        u ? { uid: u.uid, displayName: u.displayName, email: u.email, photoURL: u.photoURL } : null,
      );
      if (had && !u) void this.forgetData();
    });
  }

  async signIn(): Promise<void> {
    await signInWithPopup(this.auth, new GoogleAuthProvider());
  }

  async signOut(): Promise<void> {
    this.leaving = true;
    try {
      await signOut(this.auth);
    } finally {
      this.leaving = false;
    }
  }

  /**
   * Al salir no queda copia de los datos en el dispositivo. Si la sesión se ha cerrado sola y hay
   * cambios sin subir, se conservan: subirán al volver a entrar.
   */
  private async forgetData(): Promise<void> {
    if (!this.leaving && this.sync.pending()) return;
    try {
      await terminate(this.db);
      await clearIndexedDbPersistence(this.db);
    } catch {
      // Otra pestaña la tiene abierta: la borra ella al cerrar su sesión
    }
    // Una base cerrada no se puede volver a usar: se empieza de cero
    this.location.reload();
  }
}
