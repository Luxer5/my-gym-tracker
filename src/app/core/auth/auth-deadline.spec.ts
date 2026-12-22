import { capAuthRequests } from './auth-deadline';

const TOKEN = 'https://securetoken.googleapis.com/v1/token?key=k';
const ACCOUNT = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=k';

describe('capAuthRequests', () => {
  /** Red que no contesta nunca: solo termina si se corta */
  const hanging = () => {
    const original = vi.fn(
      (_: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_ok, ko) =>
          init?.signal?.addEventListener('abort', () => ko(init.signal!.reason)),
        ),
    );
    return { original, target: { fetch: original as typeof fetch } };
  };

  it('cuts the requests that check the session', async () => {
    const { target } = hanging();
    capAuthRequests(target, 10);
    const { fetch } = target;
    await expect(fetch(TOKEN, { method: 'POST' })).rejects.toThrow();
    await expect(fetch(ACCOUNT)).rejects.toThrow();
    const emulator = 'http://127.0.0.1:9099/securetoken.googleapis.com/v1/token?key=k';
    await expect(fetch(emulator)).rejects.toThrow();
  });

  it('leaves the rest alone, and everything once released', () => {
    const { target, original } = hanging();
    const release = capAuthRequests(target, 10);
    const init = { method: 'POST' };
    void target.fetch('https://firestore.googleapis.com/x', init);
    expect(original).toHaveBeenLastCalledWith('https://firestore.googleapis.com/x', init);
    void target.fetch('https://otro.example/?u=' + TOKEN, init);
    expect(original.mock.lastCall![1]).toBe(init);
    release();
    expect(target.fetch).toBe(original);
  });
});
