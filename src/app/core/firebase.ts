import { DOCUMENT } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';
import { FirebaseApp, initializeApp } from 'firebase/app';
import { Auth, getAuth } from 'firebase/auth';
import {
  Firestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { environment } from '../../environments/environment';
import { capAuthRequests } from './auth/auth-deadline';

/** Instancia única de Firebase (solo se crea si se usa el backend real) */
export const FIREBASE_APP = new InjectionToken<FirebaseApp>('FIREBASE_APP', {
  providedIn: 'root',
  factory: () => initializeApp(environment.firebase),
});

/**
 * Los datos se guardan también en el dispositivo (IndexedDB, compartida entre pestañas): sin
 * conexión se ven y se cambian, y los cambios suben al volver. Se borran al cerrar sesión.
 */
export const FIRESTORE = new InjectionToken<Firestore>('FIRESTORE', {
  providedIn: 'root',
  factory: () =>
    initializeFirestore(inject(FIREBASE_APP), {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    }),
});

export const FIREBASE_AUTH = new InjectionToken<Auth>('FIREBASE_AUTH', {
  providedIn: 'root',
  factory: () => {
    const release = capAuthRequests(inject(DOCUMENT).defaultView!);
    const auth = getAuth(inject(FIREBASE_APP));
    void auth.authStateReady().finally(release);
    return auth;
  },
});
