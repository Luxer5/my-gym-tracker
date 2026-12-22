/** Lo que se espera al servidor de Google para confirmar la sesión guardada al abrir la app */
export const AUTH_START_MS = 4000;

/** Servidores de la sesión de Google (también a través del emulador: http://127.0.0.1:9099/…) */
const AUTH_HOSTS = /^https?:\/\/[^?#]*\b(identitytoolkit|securetoken)\.googleapis\.com\//;

/**
 * Al abrir la app, Firebase Auth comprueba la sesión guardada con el servidor y, con poca
 * cobertura, puede quedarse esperando un minuto antes de darla por buena. No tiene opción para
 * acortarlo, así que hasta que la sesión está lista sus peticiones llevan un plazo: si se pasa, es
 * un fallo de red y la sesión se mantiene. Devuelve la función que lo deja como estaba.
 */
export function capAuthRequests(target: Pick<Window, 'fetch'>, ms = AUTH_START_MS): () => void {
  const original = target.fetch;
  const capped: typeof fetch = (input, init) =>
    original.call(
      target,
      input,
      AUTH_HOSTS.test(input instanceof Request ? input.url : String(input))
        ? { ...init, signal: AbortSignal.timeout(ms) }
        : init,
    );
  target.fetch = capped;
  return () => {
    if (target.fetch === capped) target.fetch = original;
  };
}
