import { type Page } from '@playwright/test';
import { confirmDialog, expect, goTab, test } from './fixtures';

/** El campo; la regla también habla de velocidad */
const speed = (page: Page) => page.getByLabel('Velocidad', { exact: true });

test.describe('Ritmos', () => {
  test.beforeEach(async ({ app: page }) => {
    await goTab(page, /Ritmos/);
    await expect(page).toHaveURL(/\/ritmos$/);
    await expect(page).toHaveTitle('Ritmos · GYM LOG');
  });

  test('convierte en los dos sentidos y da los tiempos a ese ritmo', async ({ app: page }) => {
    const kmh = speed(page);
    const min = page.getByLabel('Minutos por km');
    const sec = page.getByLabel('Segundos por km');
    await expect(kmh).toHaveValue('12');

    await kmh.fill('13');
    await expect(min).toHaveValue('4');
    await expect(sec).toHaveValue('37');
    await expect(page.locator('#pace-splits tbody tr').nth(1)).toContainText('4:37');

    await sec.fill('15');
    await expect(kmh).toHaveValue('14,12');

    await sec.fill('75');
    await expect(page.locator('#pace-error')).toHaveText('Los segundos van de 0 a 59.');
    await expect(kmh).toHaveValue('');
  });

  test('la regla cambia la velocidad y se ve la vuelta a la pista a ese ritmo', async ({
    app: page,
  }) => {
    const lap = page.locator('.track figcaption');
    await expect(lap).toContainText('2:00');

    await page
      .getByRole('group', { name: 'Velocidades habituales' })
      .getByRole('button', { name: /^16 km\/h/ })
      .click();
    await expect(speed(page)).toHaveValue('16');
    await expect(page.getByLabel('Minutos por km')).toHaveValue('3');
    await expect(page.getByLabel('Segundos por km')).toHaveValue('45');
    await expect(lap).toContainText('1:30');

    // Con el teclado, de medio en medio
    const ruler = page.getByRole('slider', { name: /^Velocidad/ });
    await ruler.focus();
    await page.keyboard.press('ArrowRight');
    await expect(speed(page)).toHaveValue('16,5');
    await expect(ruler).toHaveAttribute('aria-valuetext', '16,5 km/h, 3:38 /km');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  test('guarda un favorito, carga otro y lo borra', async ({ app: page }) => {
    const names = page.locator('.fav-item .item-name');
    await expect(names).toHaveText(['Rodaje Z2', 'Cinta', 'Objetivo 10K']);

    await speed(page).fill('13');
    await page.getByLabel('Nombre (opcional)').fill('Tempo');
    await page.getByRole('button', { name: 'Guardar en favoritos' }).click();
    await expect(page.locator('#pace-saved')).toHaveText('Guardado en favoritos como «Tempo»');
    await expect(names).toHaveText(['Rodaje Z2', 'Cinta', 'Tempo', 'Objetivo 10K']);

    // Un favorito escrito en km/h vuelve a la calculadora con su conversión
    await page.getByRole('button', { name: /^Usar Cinta/ }).click();
    await expect(speed(page)).toHaveValue('12,5');
    await expect(page.getByLabel('Minutos por km')).toHaveValue('4');
    await expect(page.getByLabel('Segundos por km')).toHaveValue('48');

    await page.getByRole('button', { name: 'Eliminar favorito Tempo' }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(names).toHaveText(['Rodaje Z2', 'Cinta', 'Objetivo 10K']);
  });
});
