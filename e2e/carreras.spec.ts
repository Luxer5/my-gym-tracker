import { type Page } from '@playwright/test';
import { PASTE_DESKTOP, PASTE_MOBILE } from '../src/testing/race-paste';
import { confirmDialog, expect, goTab, test } from './fixtures';

/** Vuelve a la lista con el enlace de la ficha (o de la pantalla) en la que se está */
const toRaces = (page: Page) => page.locator('.back-link').filter({ hasText: 'Carreras' }).click();

test.describe('Carreras', () => {
  test.beforeEach(async ({ app: page }) => {
    await goTab(page, /Carreras/);
    await expect(page).toHaveURL(/\/carreras$/);
  });

  test('la mejor marca, de dónde viene la mejora y una fila por carrera', async ({ app: page }) => {
    await expect(page.locator('#races-summary')).toHaveText(
      '2 carreras con tu resultado oficial de HYROX',
    );
    const best = page.getByRole('article', { name: 'Mejor marca · HYROX Madrid' });
    await expect(best.locator('.station-val')).toHaveText('1:21:15');
    await expect(best).toContainText('−6:05 desde la primera');
    await expect(
      best.getByRole('img', { name: /Evolución del tiempo oficial en HYROX Men/ }),
    ).toBeVisible();
    await expect(page.locator('#races-gains .block-val')).toHaveText(['−2:02', '−3:09', '−0:54']);

    const rows = page.locator('.race-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText('HYROX Madrid');
    await expect(rows.first()).toContainText('−6:05 vs. la anterior');
    await expect(rows.first().locator('.pb-badge')).toBeVisible();
    await expect(rows.nth(1)).toContainText('Primera carrera');
  });

  test('importar pegando el resultado oficial y ver la ficha', async ({ app: page }) => {
    await page.getByRole('link', { name: 'Importar carrera' }).click();
    await expect(page).toHaveURL(/\/carreras\/importar$/);
    await expect(page.getByRole('link', { name: /results\.hyrox\.com/ })).toHaveAttribute(
      'target',
      '_blank',
    );

    await page.getByLabel('Resultado copiado').fill(PASTE_DESKTOP);
    await expect(page.locator('#parse-status')).toContainText('16 de 16 tramos');
    await expect(page.getByLabel('Carrera', { exact: true })).toHaveValue('HYROX Barcelona');
    await expect(page.getByLabel('Running 8')).toHaveValue('04:56');
    await expect(page.getByLabel('Tiempo oficial')).toHaveValue('1:19:25');

    // Una corrección antes de guardar
    await page.getByLabel('Nota (opcional)').fill('Calor en la nave');
    await page.getByRole('button', { name: 'Guardar carrera' }).click();

    // Mejora la mejor marca: se celebra
    const party = page.getByRole('dialog', { name: 'Nueva marca' });
    await expect(party.locator('.party-num [aria-hidden]')).toHaveText('1:19:25');
    await expect(party.locator('.party-gain')).toContainText('−1:50');
    await party.getByRole('button', { name: 'Ver la carrera' }).click();
    await expect(party).toBeHidden();

    await expect(page).toHaveURL(/\/carreras\/m\d+$/);
    await expect(page).toHaveTitle('Carrera · GYM LOG');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('HYROX Barcelona');
    await expect(page.locator('#race-total')).toHaveText('1:19:25');
    await expect(page.locator('#race-delta')).toHaveText('1:50 más rápido que Madrid');
    await expect(page.locator('#race-facts')).toContainText('512');
    await expect(page.locator('#race-laps canvas')).toBeVisible();
    await expect(page.locator('#race-insights li')).toHaveCount(5);
    await expect(page.locator('.race-note')).toHaveText('«Calor en la nave»');

    await page.getByText('Ver la tabla').click();
    await expect(page.locator('#race-splits-table')).toContainText('Wall Balls');

    await toRaces(page);
    await expect(page.locator('.race-row')).toHaveCount(3);
    await expect(page.locator('.race-row').first()).toContainText('HYROX Barcelona');
  });

  test('marcador: desde la ficha oficial abre GYM LOG con la carrera rellenada', async ({
    app: page,
    context,
  }) => {
    await page.getByRole('link', { name: 'Importar carrera' }).click();
    const href = (await page.locator('#bookmarklet').getAttribute('href'))!;
    const script = decodeURIComponent(href.slice('javascript:'.length));

    // Ficha oficial simulada: la petición se responde aquí y no sale a internet
    const official = await context.newPage();
    await official.route('https://results.hyrox.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<title>HYROX - For Every Body: Atleta Demo</title><pre>${PASTE_DESKTOP}</pre>`,
      }),
    );
    await official.goto('https://results.hyrox.com/season-8/ficha');
    const [app] = await Promise.all([context.waitForEvent('page'), official.evaluate(script)]);

    // Pestaña nueva: primero el acceso, luego la importación
    await app.getByRole('button', { name: 'Continuar con Google' }).click();
    await expect(app.locator('#parse-status')).toContainText('Leído de tu ficha oficial');
    await expect(app.locator('#parse-status')).toContainText('16 de 16 tramos');
    await expect(app.getByLabel('Carrera', { exact: true })).toHaveValue('HYROX Barcelona');
    await expect(app.getByLabel('Atleta', { exact: true })).toHaveValue('Atleta Demo');
    await expect(app).toHaveURL(/\/carreras\/importar$/);
    await app.getByRole('button', { name: 'Guardar carrera' }).click();
    await expect(app.locator('#race-total')).toHaveText('1:19:25');
  });

  test('estimador: parte de la última carrera y los deslizadores cambian el tiempo', async ({
    app: page,
  }) => {
    await page.getByRole('link', { name: 'Estimador' }).click();
    await expect(page).toHaveURL(/\/carreras\/estimador$/);
    await expect(page.locator('#est-total')).toHaveText('1:21:15');
    await page.locator('#est-run').fill('288');
    await expect(page.locator('#est-total')).toHaveText('1:20:46');
    await expect(page.locator('#est-run-total')).toContainText('38:24');
    await page.locator('#est-rox').fill('300');
    await expect(page.locator('#est-delta')).toHaveText('2:07 más rápido que HYROX Madrid');
    await page.getByRole('button', { name: 'Restablecer' }).click();
    await expect(page.locator('#est-total')).toHaveText('1:21:15');

    // Desde la ficha de otra carrera, esa es la de partida
    await toRaces(page);
    await page.locator('.race-row', { hasText: 'HYROX Valencia' }).click();
    await page.getByRole('link', { name: 'Estimar desde aquí' }).click();
    await expect(page.locator('#est-total')).toHaveText('1:27:20');
  });

  test('copia desde el móvil, con un tramo que falta', async ({ app: page }) => {
    await page.getByRole('link', { name: 'Importar carrera' }).click();
    await page.getByLabel('Resultado copiado').fill(PASTE_MOBILE.replace('Sled Pull\n03:56', ''));
    await expect(page.locator('#parse-status')).toContainText('Falta: Sled Pull');
    await page.getByRole('button', { name: 'Guardar carrera' }).click();
    await expect(page.locator('.toast--error')).toHaveText('Revisa el tiempo de Sled Pull.');
    await page.getByLabel('Sled Pull').fill('3:56');
    await page.getByRole('button', { name: 'Guardar carrera' }).click();
    await expect(page.locator('#race-total')).toHaveText('1:19:25');
  });

  test('la carrera se repite sola; se para, se arrastra y se vuelve a ver', async ({
    app: page,
  }) => {
    await page.locator('.race-row', { hasText: 'HYROX Madrid' }).click();
    const replay = page.getByRole('region', { name: 'Repetición de la carrera' });
    const clock = replay.locator('.replay-clock');
    await expect(clock).not.toHaveText('0:00');
    await replay.getByRole('button', { name: 'Pausar' }).click();
    const stopped = await clock.textContent();
    await expect(replay.getByRole('button', { name: 'Seguir' })).toBeVisible();
    await expect(clock).toHaveText(stopped!);

    // La línea del tiempo, con el teclado o arrastrando
    const line = replay.getByRole('slider', { name: 'Momento de la carrera' });
    await line.press('Home');
    await expect(clock).toHaveText('0:00');
    await line.fill('7.5');
    await expect(replay).toContainText('Madrid: Burpee Broad Jump');
    await expect(replay).toContainText('de ventaja');
    await line.press('End');
    await expect(clock).toHaveText('1:21:15');
    await expect(replay.locator('.replay-lead')).toHaveText('6:05 de ventaja');

    await replay.getByRole('button', { name: 'Repetir la carrera' }).click();
    await expect(replay.getByRole('button', { name: 'Pausar' })).toBeVisible();
  });

  test('con «reducir movimiento» se ve directamente el final', async ({ app: page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator('.race-row', { hasText: 'HYROX Madrid' }).click();
    await expect(page.locator('.replay-clock')).toHaveText('1:21:15');
    await expect(page.locator('.replay-play')).toBeHidden();
  });

  test('comparar con otra carrera y eliminar', async ({ app: page }) => {
    await page.locator('.race-row', { hasText: 'HYROX Madrid' }).click();
    await expect(page.locator('#race-compare canvas')).toBeVisible();
    await expect(page.locator('#race-gap canvas')).toBeVisible();
    await page.getByText('Ver la tabla').click();
    await expect(page.locator('#race-splits-table .row-total')).toContainText('−6:05');

    await page.getByLabel('Comparar con').selectOption({ label: 'Sin comparar' });
    await expect(page.locator('#race-compare')).toBeHidden();
    await expect(page.locator('#race-delta')).toBeHidden();
    await expect(page.locator('#race-splits-table .row-total')).toHaveText(
      /^\s*Total\s*1:21:15\s*$/,
    );

    await page.getByRole('button', { name: 'Eliminar carrera' }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(page).toHaveURL(/\/carreras$/);
    await expect(page.locator('.race-row')).toHaveCount(1);
  });
});
