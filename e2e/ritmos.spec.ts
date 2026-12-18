import { confirmDialog, expect, goTab, test } from './fixtures';

test.describe('Ritmos', () => {
  test.beforeEach(async ({ app: page }) => {
    await goTab(page, /Ritmos/);
    await expect(page).toHaveURL(/\/ritmos$/);
    await expect(page).toHaveTitle('Ritmos · GYM LOG');
  });

  test('convierte en los dos sentidos y da los tiempos a ese ritmo', async ({ app: page }) => {
    const kmh = page.getByLabel('Velocidad');
    const min = page.getByLabel('Minutos por km');
    const sec = page.getByLabel('Segundos por km');
    await expect(kmh).toHaveValue('12');

    await kmh.fill('13');
    await expect(min).toHaveValue('4');
    await expect(sec).toHaveValue('37');
    await expect(page.locator('#pace-splits tbody tr').nth(1)).toContainText('04:37');

    await sec.fill('15');
    await expect(kmh).toHaveValue('14,12');

    await sec.fill('75');
    await expect(page.locator('#pace-error')).toHaveText('Los segundos van de 0 a 59.');
    await expect(kmh).toHaveValue('');
  });

  test('guarda un favorito, carga otro y lo borra', async ({ app: page }) => {
    const names = page.locator('.fav-name');
    await expect(names).toHaveText(['Rodaje Z2', 'Cinta', 'Objetivo 10K']);

    await page.getByLabel('Velocidad').fill('13');
    await page.getByLabel('Nombre (opcional)').fill('Tempo');
    await page.getByRole('button', { name: 'Guardar en favoritos' }).click();
    await expect(page.locator('#pace-saved')).toHaveText('Guardado en favoritos como «Tempo»');
    await expect(names).toHaveText(['Rodaje Z2', 'Cinta', 'Tempo', 'Objetivo 10K']);

    // Un favorito escrito en km/h vuelve a la calculadora con su conversión
    await page.getByRole('button', { name: /^Usar Cinta/ }).click();
    await expect(page.getByLabel('Velocidad')).toHaveValue('12,5');
    await expect(page.getByLabel('Minutos por km')).toHaveValue('4');
    await expect(page.getByLabel('Segundos por km')).toHaveValue('48');

    await page.getByRole('button', { name: 'Eliminar favorito Tempo' }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(names).toHaveText(['Rodaje Z2', 'Cinta', 'Objetivo 10K']);
  });
});
