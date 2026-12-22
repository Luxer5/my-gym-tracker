import type { Page } from '@playwright/test';
import { expect, goTab, test } from '../fixtures';

/**
 * Espera a que el service worker controle la página y tenga ya guardados todos los ficheros de la
 * app: se activa antes de terminar de descargarlos, y sin red lo que falte daría un 504 (y ngsw
 * daría la versión por rota). Con expect.poll: waitForFunction no espera a una función async, la
 * promesa ya cuenta como «verdadero».
 */
async function installed(page: Page): Promise<void> {
  const ngsw = await (await page.request.get('/ngsw.json')).json();
  const urls: string[] = ngsw.assetGroups.find((g: { name: string }) => g.name === 'app').urls;
  const missing = () =>
    page.evaluate(async (wanted) => {
      if (!navigator.serviceWorker.controller) return wanted;
      const name = (await caches.keys()).find((n) => n.endsWith(':assets:app:cache'));
      if (!name) return wanted;
      const cached = await (await caches.open(name)).keys();
      const paths = new Set(cached.map((r) => new URL(r.url).pathname));
      return wanted.filter((u) => !paths.has(u));
    }, urls);
  await expect.poll(missing, { timeout: 60_000, intervals: [250] }).toEqual([]);
}

test.describe('La app instalada', () => {
  test('lo que guarda el service worker: la app entera y la letra latina', async ({ request }) => {
    const ngsw = await (await request.get('/ngsw.json')).json();
    const [app] = ngsw.assetGroups;
    expect(app.installMode).toBe('prefetch');
    expect(app.urls).toEqual(
      expect.arrayContaining([
        '/index.html',
        '/manifest.webmanifest',
        expect.stringMatching(/^\/main-\w+\.js$/),
        expect.stringMatching(/^\/styles-\w+\.css$/),
        expect.stringMatching(/^\/media\/archivo-latin-wdth-normal-\w+\.woff2$/),
      ]),
    );
    expect(app.urls).not.toContainEqual(expect.stringMatching(/vietnamese/));
  });

  test('sin conexión abre, se mueve por todas las pantallas y sigue guardando', async ({
    anon: page,
    context,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Continuar con Google' }).click();
    await expect(page.locator('#exercise-grid')).toBeVisible();
    await installed(page);

    await context.setOffline(true);
    // Una dirección cualquiera, recargando: la sirve el service worker
    await page.goto('/carreras/c2');
    await expect(page.locator('h1')).toHaveText('HYROX Madrid');
    await expect(page.locator('#race-laps canvas')).toBeVisible();
    await expect(page.locator('.sync-chip')).toHaveText('Sin conexión');

    await goTab(page, /Hyrox/);
    await expect(page.locator('#hyrox-list')).toBeVisible();
    await goTab(page, /Ritmos/);
    await expect(page.locator('#pace-kmh')).toBeVisible();
    await goTab(page, /Gym/);
    await page.getByRole('button', { name: 'Nuevo ejercicio' }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel('Nombre').fill('Peso muerto');
    await dlg.getByRole('button', { name: 'Guardar ejercicio' }).click();
    await expect(page.locator('.toast--success')).toContainText('Se subirá cuando haya conexión.');

    // La letra de la app es la suya, también sin conexión
    const loaded = await page.evaluate(() =>
      [...document.fonts].some((f) => f.family.includes('Archivo') && f.status === 'loaded'),
    );
    expect(loaded).toBe(true);
  });
});
