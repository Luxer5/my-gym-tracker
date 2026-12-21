import {
  TODAY_TEXT,
  confirmDialog,
  exerciseRow,
  expect,
  openExercise,
  test,
  toExerciseList,
} from './fixtures';

test.describe('Gym', () => {
  test('resumen y lista de los datos de demo', async ({ app: page }) => {
    await expect(page).toHaveTitle('Gym · GYM LOG');
    await expect(page.locator('#gym-summary')).toHaveText('3 ejercicios · 3 PR · 2 RM');
    await expect(page.locator('.ex-row')).toHaveCount(3);
    const squat = exerciseRow(page, 'Sentadilla');
    await expect(squat.locator('.ex-val')).toHaveText('140');
    await expect(squat.locator('.ex-tag')).toHaveText('kg · PR');
  });

  test('alta de ejercicio, registro, historial y borrado', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Nuevo ejercicio' }).click();
    const dlg = page.getByRole('dialog');
    await expect(dlg.getByLabel('Nombre')).toBeFocused();
    await dlg.getByLabel('Nombre').fill('Peso muerto');
    await dlg.getByLabel('Categoría').selectOption('Piernas');
    await dlg.getByRole('button', { name: 'Guardar ejercicio' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.locator('.toast--success')).toContainText('«Peso muerto» añadido');

    const detail = await openExercise(page, 'Peso muerto');
    await expect(detail).toContainText('Aún no hay marcas de Peso muerto');
    await detail.getByRole('button', { name: 'Registrar marca' }).click();
    const rec = page.getByRole('dialog', { name: 'Nuevo registro' });
    await rec.getByRole('button', { name: /3RM/ }).click();
    await rec.getByLabel('Peso (kg)').fill('160');
    await rec.getByLabel('Nota (opcional)').fill('con straps');
    await rec.getByRole('button', { name: 'Guardar registro' }).click();
    // La primera marca de un tipo no supera a ninguna: se guarda sin celebración
    await expect(page.getByRole('dialog')).toBeHidden();

    await expect(detail.getByRole('button', { name: /3RM\s*160/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(detail.locator('.detail-sub')).toHaveText(
      `Piernas · Último registro: ${TODAY_TEXT}`,
    );

    await detail.getByRole('button', { name: /Historial \(1\)/ }).click();
    await expect(detail.locator('.history-entry')).toContainText('con straps');
    await detail.getByRole('button', { name: /Eliminar registro 3RM/ }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(detail).toContainText('Aún no hay marcas de Peso muerto');

    await detail.getByRole('button', { name: 'Eliminar Peso muerto' }).click();
    await confirmDialog(page, 'Eliminar');
    await expect(detail).toBeHidden();
    await expect(page.locator('#exercise-grid')).toBeVisible();
    await expect(exerciseRow(page, 'Peso muerto')).toHaveCount(0);
  });

  test('cambiar el nombre de un ejercicio conserva sus marcas', async ({ app: page }) => {
    const bench = await openExercise(page, 'Press banca');
    await bench.getByRole('button', { name: 'Editar Press banca' }).click();
    const dlg = page.getByRole('dialog', { name: 'Editar ejercicio' });
    await expect(dlg.getByLabel('Nombre')).toHaveValue('Press banca');
    await expect(dlg.getByLabel('Unidad')).toBeDisabled();
    await dlg.getByLabel('Nombre').fill('Press banca inclinado');
    await dlg.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(dlg).toBeHidden();
    await expect(page.locator('.toast--success')).toContainText('«Press banca inclinado» guardado');
    const detail = page.getByRole('article', { name: 'Press banca inclinado' });
    await expect(detail.getByRole('button', { name: /PR\s*95/ })).toBeVisible();
    await toExerciseList(page);
    await expect(exerciseRow(page, 'Press banca inclinado').locator('.ex-val')).toHaveText('95');
  });

  test('porcentajes de una marca: botones, regla, campo y barra', async ({ app: page }) => {
    const squat = await openExercise(page, 'Sentadilla');
    const figure = squat.locator('.station-val');
    const load = squat.locator('#pct-load');
    const field = squat.getByLabel('Porcentaje', { exact: true });
    await expect(figure).toHaveText('112');
    await expect(load).toHaveText('Monta 112,5 kg: 25 + 20 + 1,25 por lado');

    await squat.getByRole('button', { name: /5RM\s*115/ }).click();
    await expect(figure).toHaveText('92');
    await squat.locator('.preset', { hasText: '60' }).first().click();
    await expect(figure).toHaveText('69');
    await expect(squat.locator('.station-caption')).toHaveText('60 % de tu 5RM de 115 kg');
    await squat.getByRole('button', { name: 'Subir un 1 %' }).click();
    await expect(field).toHaveValue('61');
    await expect(figure).toHaveText('70,15');

    await squat.getByRole('slider', { name: /de 5 en 5/ }).press('End');
    await expect(field).toHaveValue('100');
    await expect(figure).toHaveText('115');

    await field.fill('82,5');
    await expect(figure).toHaveText('94,88');
    await field.fill('500');
    await expect(squat.locator('#pct-error')).toHaveText('El porcentaje va de 1 a 200.');
    await field.fill('80');

    // Con qué se carga: se recuerda en este dispositivo
    await squat.getByLabel('Con qué se carga').selectOption({ label: 'Mancuernas o máquina' });
    await expect(load).toHaveText('Busca 92 kg o el peso más cercano que tengas');
    await page.reload();
    await expect(squat.getByLabel('Con qué se carga')).toHaveValue('free');
  });

  test('superar una marca se celebra', async ({ app: page }) => {
    const bench = await openExercise(page, 'Press banca');
    await bench.getByRole('button', { name: 'Registrar marca' }).click();
    const rec = page.getByRole('dialog', { name: 'Nuevo registro' });
    await rec.getByLabel('Peso (kg)').fill('102.5');
    await rec.getByRole('button', { name: 'Guardar registro' }).click();
    const party = page.getByRole('dialog', { name: 'Nuevo PR' });
    await expect(party.locator('.party-num > [aria-hidden]')).toHaveText('102,5');
    await expect(party).toContainText('+7,5 kg');
    await expect(party.getByRole('button', { name: 'Volver a Press banca' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(party).toBeHidden();
    await expect(bench.getByRole('button', { name: /PR\s*102,5/ })).toBeVisible();
  });

  test('la ficha tiene su dirección y nada desborda la pantalla', async ({ app: page }) => {
    await openExercise(page, 'Press banca');
    await expect(page).toHaveURL(/\/gym\?ejercicio=e2$/);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page.reload();
    await expect(page.getByRole('article', { name: 'Press banca' })).toBeVisible();
    await toExerciseList(page);
    await expect(page.locator('.ex-row')).toHaveCount(3);
  });

  test('los datos que faltan se avisan sin cerrar la ventana', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Nuevo ejercicio' }).click();
    await page.getByRole('button', { name: 'Guardar ejercicio' }).click();
    await expect(page.locator('.toast--error')).toHaveText('Escribe el nombre del ejercicio.');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('filtro por categoría', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Empuje', exact: true }).click();
    await expect(page.locator('.ex-row')).toHaveCount(1);
    await expect(exerciseRow(page, 'Press banca')).toBeVisible();
    await page.getByRole('button', { name: 'Todos' }).click();
    await expect(page.locator('.ex-row')).toHaveCount(3);
  });
});
