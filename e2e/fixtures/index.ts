import { expect, test as base, type Locator, type Page } from '@playwright/test';

/** Instante congelado: 7 oct 2026, 10:00 en Madrid. Todas las fechas «hoy» de la app salen de aquí */
export const NOW = '2026-10-07T08:00:00Z';
export const TODAY_DMY = '07/10/2026';
export const TODAY_TEXT = '7 oct 2026';

interface Fixtures {
  /** Página sin sesión (reloj fijado y control de errores del navegador) */
  anon: Page;
  /** Página con la sesión de demo iniciada, en la pantalla Gym */
  app: Page;
}

export const test = base.extend<Fixtures>({
  anon: async ({ page }, use) => {
    // Reloj congelado en el instante pero que avanza (los temporizadores de la app siguen funcionando)
    await page.clock.install({ time: new Date(NOW) });
    // Cualquier excepción no controlada o console.error de la app hace fallar la prueba
    const problems: string[] = [];
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') problems.push(`console.error: ${m.text()}`);
    });
    await use(page);
    expect(problems, 'errores en el navegador').toEqual([]);
  },
  app: async ({ anon }, use) => {
    await anon.goto('/');
    await anon.getByRole('button', { name: 'Continuar con Google' }).click();
    await expect(anon.locator('#screen-app')).toBeVisible();
    await expect(anon.locator('#exercise-grid')).toBeVisible();
    await use(anon);
  },
});

export { expect };

/** Navega pulsando la pestaña */
export async function goTab(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole('navigation', { name: 'Secciones' }).getByRole('link', { name }).click();
}

/** Fila de un ejercicio (Gym) o de un test (Hyrox) en su lista */
export const itemRow = (page: Page, name: string): Locator =>
  page.locator('.item-row').filter({ has: page.getByText(name, { exact: true }) });

/** Deja a la vista la lista: en el móvil, vuelve de la ficha; en escritorio ya está al lado */
async function toList(page: Page, screen: string, list: string): Promise<void> {
  const back = page.getByRole('button', { name: `Volver a ${screen}` });
  if (await back.isVisible()) await back.click();
  await expect(page.locator(list)).toBeVisible();
}
export const toExerciseList = (page: Page) => toList(page, 'Ejercicios', '#exercise-grid');
export const toTestList = (page: Page) => toList(page, 'Hyrox', '#hyrox-list');

/** Abre la ficha de un ejercicio desde la lista */
export async function openExercise(page: Page, name: string): Promise<Locator> {
  await toExerciseList(page);
  await itemRow(page, name).click();
  const detail = page.getByRole('article', { name, exact: true });
  await expect(detail).toBeVisible();
  return detail;
}

/** Abre la ficha de una estación o de un test de carrera desde la lista de Hyrox */
export async function openTest(page: Page, name: string): Promise<Locator> {
  await toTestList(page);
  await itemRow(page, name).click();
  const detail = page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });
  await expect(detail).toBeVisible();
  return detail;
}

/** Responde al diálogo de confirmación de la app */
export async function confirmDialog(page: Page, button: string): Promise<void> {
  const dlg = page.getByRole('alertdialog');
  await expect(dlg).toBeVisible();
  await dlg.getByRole('button', { name: button }).click();
  await expect(dlg).toBeHidden();
}
