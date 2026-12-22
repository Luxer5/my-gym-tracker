import { readFile } from 'node:fs/promises';
import type { Download, Page } from '@playwright/test';
import { confirmDialog, expect, goTab, openExercise, test, toExerciseList } from './fixtures';

/** Pulsa y espera la descarga que provoca */
async function download(page: Page, click: () => Promise<void>): Promise<Download> {
  const [file] = await Promise.all([page.waitForEvent('download'), click()]);
  return file;
}
const text = async (file: Download) => readFile(await file.path(), 'utf8');

test.describe('Corregir y deshacer', () => {
  test('un registro se corrige desde el historial', async ({ app: page }) => {
    const detail = await openExercise(page, 'Press banca');
    await detail.getByRole('button', { name: /Historial \(2\)/ }).click();
    await detail.getByRole('button', { name: 'Editar registro PR del 10/07/2026' }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg.getByLabel(/^Peso/)).toHaveValue('95');
    await dlg.getByLabel(/^Peso/).fill('97.5');
    await dlg.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.locator('.toast--success')).toContainText('Registro corregido');
    await expect(detail.locator('.history-entry')).toHaveCount(2);
    await expect(detail.locator('.history-entry', { hasText: '97,5 kg' })).toBeVisible();
  });

  test('lo borrado vuelve con «Deshacer»', async ({ app: page }) => {
    const detail = await openExercise(page, 'Sentadilla');
    await detail.getByRole('button', { name: /Historial \(3\)/ }).click();
    await detail.getByRole('button', { name: 'Eliminar registro 5RM del 02/09/2026' }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(detail.locator('.history-entry')).toHaveCount(2);
    await page.locator('.toast').getByRole('button', { name: 'Deshacer' }).click();
    await expect(page.locator('.toast', { hasText: 'Recuperado ✓' })).toBeVisible();
    await expect(detail.locator('.history-entry')).toHaveCount(3);
  });

  test('una carrera se corrige en su propia pantalla', async ({ app: page }) => {
    await goTab(page, /Carreras/);
    await page.locator('.race-row', { hasText: 'HYROX Madrid' }).click();
    await page.getByRole('link', { name: 'Editar carrera' }).click();
    await expect(page).toHaveURL(/\/carreras\/c2\/editar$/);
    await expect(page).toHaveTitle('Editar carrera · GYM LOG');
    await expect(page.locator('#race-event')).toHaveValue('HYROX Madrid');
    await page.locator('#race-rank').fill('598');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page).toHaveURL(/\/carreras\/c2$/);
    await expect(page.locator('#race-facts')).toContainText('598');
  });
});

test.describe('Sin conexión', () => {
  test('se sigue apuntando y se avisa de que subirá al volver', async ({ app: page, context }) => {
    const chip = page.locator('.sync-chip');
    await context.setOffline(true);
    await expect(chip).toHaveText('Sin conexión');

    const detail = await openExercise(page, 'Dominadas lastradas');
    await detail.getByRole('button', { name: 'Registrar marca' }).click();
    const dlg = page.getByRole('dialog');
    await dlg.getByLabel(/^Peso/).fill('20');
    await dlg.getByRole('button', { name: 'Guardar registro' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.locator('.toast--success')).toContainText('Se subirá cuando haya conexión.');
    await expect(detail.locator('.segment', { hasText: 'PR' })).toContainText('20');

    await context.setOffline(false);
    await toExerciseList(page);
    await expect(chip).toBeHidden();
  });
});

test.describe('Tu cuenta', () => {
  test('copia de los datos: todo en JSON y cada tabla en CSV', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Tu cuenta: Atleta Demo' }).click();
    const dlg = page.getByRole('dialog', { name: 'Tu cuenta' });
    await expect(dlg).toContainText('demo@example.com');
    await expect(dlg).toContainText('Todo guardado en la nube');

    const json = await download(page, () =>
      dlg.getByRole('button', { name: 'Descargar todo (JSON)' }).click(),
    );
    expect(json.suggestedFilename()).toBe('gym-log-2026-10-07.json');
    const copy = JSON.parse(await text(json));
    expect(copy).toMatchObject({ app: 'GYM LOG', version: 1 });
    expect(copy.exercises[0]).toMatchObject({ name: 'Sentadilla', records: { length: 3 } });
    expect(copy.races).toHaveLength(2);

    const gym = await download(page, () =>
      dlg.getByRole('button', { name: 'Gym', exact: true }).click(),
    );
    expect(gym.suggestedFilename()).toBe('gym-log-gym-2026-10-07.csv');
    expect(await text(gym)).toMatch(
      /^\uFEFFEjercicio;Categoría;Marca;Peso;Unidad;Fecha;Nota\r\nSentadilla;Piernas;PR;140;kg;2026-09-20;sin faja\r\n/,
    );
  });
});
