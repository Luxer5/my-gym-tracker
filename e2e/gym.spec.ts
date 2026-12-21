import { TODAY_DMY, confirmDialog, exerciseCard, expect, test } from './fixtures';

test.describe('Gym', () => {
  test('resumen y tarjetas de los datos de demo', async ({ app: page }) => {
    await expect(page).toHaveTitle('Gym · GYM LOG');
    await expect(page.locator('#gym-summary .summary-val')).toHaveText(['3', '3', '2']);
    await expect(page.locator('app-exercise-card')).toHaveCount(3);
    const squat = exerciseCard(page, 'Sentadilla');
    await expect(squat.locator('.rm-box.is-pr .rm-val')).toHaveText('140kg');
    await expect(squat.locator('.rm-tag')).toHaveText([/^\s*PR/, /^\s*3RM/, /^\s*5RM/]);
  });

  test('alta de ejercicio, registro, historial y borrado', async ({ app: page }) => {
    await page.getByRole('button', { name: '+ Nuevo ejercicio' }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg.getByLabel('Nombre')).toBeFocused();
    await dlg.getByLabel('Nombre').fill('Peso muerto');
    await dlg.getByLabel('Categoría').selectOption('Piernas');
    await dlg.getByRole('button', { name: 'Guardar ejercicio' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.locator('.toast--success')).toContainText('«Peso muerto» añadido');

    const card = exerciseCard(page, 'Peso muerto');
    await card.getByRole('button', { name: '+ Registro' }).click();
    const rec = page.getByRole('dialog');
    await rec.getByRole('button', { name: /3RM/ }).click();
    await rec.getByLabel('Peso (kg)').fill('160');
    await rec.getByLabel('Nota (opcional)').fill('con straps');
    await rec.getByRole('button', { name: 'Guardar registro' }).click();
    await expect(rec).toBeHidden();

    await expect(card.locator('.rm-box').nth(1).locator('.rm-val')).toHaveText('160kg');
    await expect(card.locator('.card-date')).toHaveText(`Último registro: ${TODAY_DMY}`);
    await expect(page.locator('#gym-summary .summary-val')).toHaveText(['4', '3', '3']);

    await card.getByRole('button', { name: /Historial \(1\)/ }).click();
    await expect(card.locator('.history-entry')).toContainText('con straps');
    await card.getByRole('button', { name: /Eliminar registro 3RM/ }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(card.locator('.rm-box').nth(1).locator('.rm-val')).toHaveText('—');

    await card.getByRole('button', { name: 'Eliminar Peso muerto' }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(card).toHaveCount(0);
  });

  test('cambiar el nombre de un ejercicio conserva sus marcas', async ({ app: page }) => {
    const bench = exerciseCard(page, 'Press banca');
    await bench.getByRole('button', { name: 'Editar Press banca' }).click();
    const dlg = page.getByRole('dialog', { name: 'Editar ejercicio' });
    await expect(dlg.getByLabel('Nombre')).toHaveValue('Press banca');
    await expect(dlg.getByLabel('Unidad')).toBeDisabled();
    await dlg.getByLabel('Nombre').fill('Press banca inclinado');
    await dlg.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.locator('.toast--success')).toContainText('«Press banca inclinado» guardado');
    await expect(bench).toHaveCount(0);
    const card = exerciseCard(page, 'Press banca inclinado');
    await expect(card.locator('.ex-category')).toHaveText('Empuje');
    await expect(page.locator('#gym-summary .summary-val')).toHaveText(['3', '3', '2']);
  });

  test('porcentajes de una marca: los habituales y uno escrito', async ({ app: page }) => {
    const squat = exerciseCard(page, 'Sentadilla');
    await squat.getByRole('button', { name: /^5RM .*Calcular porcentajes/ }).click();
    const dlg = page.getByRole('dialog', { name: 'Porcentajes del 5RM' });
    await expect(dlg.locator('#pct-result')).toContainText('92 kg');
    await dlg.getByRole('button', { name: '60 %' }).click();
    await expect(dlg.locator('#pct-result')).toContainText('69 kg');
    await expect(dlg.locator('#pct-result')).toContainText('60 % de 115 kg');
    await dlg.getByLabel('Otro porcentaje').fill('82,5');
    await expect(dlg.locator('#pct-result')).toContainText('94,88 kg');
    await dlg.getByLabel('Otro porcentaje').fill('500');
    await expect(dlg.locator('#pct-error')).toHaveText('El porcentaje va de 1 a 200.');
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
  });

  test('los datos que faltan se avisan sin cerrar la ventana', async ({ app: page }) => {
    await page.getByRole('button', { name: '+ Nuevo ejercicio' }).click();
    await page.getByRole('button', { name: 'Guardar ejercicio' }).click();
    await expect(page.locator('.toast--error')).toHaveText('Escribe el nombre del ejercicio.');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('filtro por categoría', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Empuje', exact: true }).click();
    await expect(page.locator('app-exercise-card')).toHaveCount(1);
    await expect(exerciseCard(page, 'Press banca')).toBeVisible();
    await page.getByRole('button', { name: 'Todos' }).click();
    await expect(page.locator('app-exercise-card')).toHaveCount(3);
  });
});
