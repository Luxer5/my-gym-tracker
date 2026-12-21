import {
  TODAY_TEXT,
  confirmDialog,
  expect,
  goTab,
  itemRow,
  openTest,
  test,
  toTestList,
} from './fixtures';

test.describe('Hyrox', () => {
  test.beforeEach(async ({ app: page }) => {
    await goTab(page, /Hyrox/);
    await expect(page).toHaveURL(/\/hyrox$/);
  });

  test('lista en orden de carrera y ficha con los tests corriendo', async ({ app: page }) => {
    await expect(page.locator('#hyrox-summary')).toHaveText('4 tests · 3 estaciones');
    await expect(page.locator('.item-name')).toHaveText([
      'SkiErg',
      "Farmer's Carry",
      'Wall Balls',
      'Test VAM',
      "Test Jim Vance 30'",
    ]);
    await expect(itemRow(page, 'SkiErg').locator('.item-val')).toHaveText('3:48');
    await expect(itemRow(page, 'SkiErg').locator('.item-tag')).toHaveText('−0:13');

    const ski = await openTest(page, 'SkiErg');
    await expect(page).toHaveURL(/test=SkiErg/);
    // La cifra cuenta hasta la mejor marca
    await expect(ski.locator('.station-val')).toHaveText('3:48');
    await expect(ski.locator('.lane')).toHaveCount(2);
    await expect(ski.locator('.lane--best')).toContainText('25 sep 2026');
    await expect(ski.locator('.lane').last().locator('.lane-gap')).toHaveText('+0:13');
    await ski.getByRole('button', { name: 'Repetir la salida' }).click();
    await expect(ski.locator('.lane--best .lane-gap')).toBeVisible();

    // El apóstrofo de la estación rompía el botón del historial
    const farmer = await openTest(page, "Farmer's Carry");
    await farmer.getByRole('button', { name: /Historial/ }).click();
    await expect(farmer.locator('.history-entry')).toHaveCount(1);
  });

  test('un test más rápido es récord y pasa a ser la mejor marca', async ({ app: page }) => {
    const ski = await openTest(page, 'SkiErg');
    await ski.getByRole('button', { name: 'Registrar test' }).click();
    const form = page.locator('#hyrox-form');
    // La estación y la distancia vienen puestas: solo falta el tiempo
    await expect(form.getByLabel('Estación')).toHaveValue('SkiErg');
    await expect(form.getByLabel('Distancia (m)')).toHaveValue('1000');
    await expect(form.getByLabel('Minutos')).toBeFocused();
    await form.getByLabel('Minutos').fill('3');
    await form.getByLabel('Segundos').fill('30');
    await form.getByRole('button', { name: 'Guardar test' }).click();

    const party = page.getByRole('dialog', { name: 'Nuevo récord' });
    await expect(party).toBeVisible();
    await expect(party.locator('.party-num [aria-hidden]')).toHaveText('3:30');
    await expect(party.locator('.party-gain strong')).toHaveText('−0:18');
    await party.getByRole('button', { name: 'Volver a SkiErg 1000 m' }).click();
    await expect(party).toBeHidden();

    await expect(ski.locator('.station-val')).toHaveText('3:30');
    await expect(ski.locator('.station-caption')).toHaveText(`Mejor marca · ${TODAY_TEXT}`);
    await expect(ski.locator('.facts')).toContainText('−0:31 desde el primer test');
    await expect(ski.locator('.lane')).toHaveCount(3);

    await ski.getByRole('button', { name: /Historial/ }).click();
    await ski
      .getByRole('button', { name: /Eliminar test/ })
      .first()
      .click();
    await confirmDialog(page, 'Eliminar');
    await expect(ski.locator('.station-val')).toHaveText('3:48');
    await toTestList(page);
    await expect(itemRow(page, 'SkiErg').locator('.item-val')).toHaveText('3:48');
  });

  test('tests de carrera: un VAM nuevo recalcula las zonas', async ({ app: page }) => {
    const vam = await openTest(page, 'Test VAM');
    await expect(vam.locator('.station-val')).toHaveText('1380');

    await vam.getByRole('button', { name: 'Registrar test' }).click();
    const form = page.locator('#run-test-form');
    await form.getByLabel('Distancia en 6 minutos (m)').fill('1.4');
    await form.getByRole('button', { name: 'Guardar test' }).click();
    await expect(page.locator('.toast--error')).toHaveText(
      'La distancia va en metros (p. ej. 1400).',
    );
    await form.getByLabel('Distancia en 6 minutos (m)').fill('1400');
    await form.getByRole('button', { name: 'Guardar test' }).click();
    await expect(page.locator('.party-gain strong')).toHaveText('+20 m');
    await page.keyboard.press('Escape');
    await expect(page.locator('.party')).toBeHidden();

    await expect(vam.locator('.station-val')).toHaveText('1400');
    await expect(vam.locator('.facts')).toContainText('14,0 km/h · 4:17 /km');
    await expect(vam.locator('.zone-table tbody tr').first()).toContainText('6:36 /km');

    await vam.getByRole('button', { name: /Historial/ }).click();
    await vam
      .getByRole('button', { name: /Eliminar Test VAM/ })
      .first()
      .click();
    await confirmDialog(page, 'Eliminar');
    await expect(vam.locator('.station-val')).toHaveText('1380');
  });

  test('peso a mano y estación con nombre libre', async ({ app: page }) => {
    await page.getByRole('button', { name: 'Nuevo test' }).click();
    const form = page.locator('#hyrox-form');
    await form.getByLabel('Estación').selectOption('Sled Pull');
    await form.getByLabel('Peso (kg)').selectOption('otro');
    await form.getByLabel('Peso en kg').fill('90');
    await form.getByLabel('Minutos').fill('2');
    await form.getByRole('button', { name: 'Guardar test' }).click();
    await expect(form).toBeHidden();
    await expect(itemRow(page, 'Sled Pull').locator('.item-sub')).toHaveText(
      `90 kg · ${TODAY_TEXT}`,
    );

    await page.getByRole('button', { name: 'Nuevo test' }).click();
    await form.getByLabel('Estación').selectOption('Otro');
    await expect(form.getByLabel('Distancia (m)')).toHaveCount(0);
    await form.getByLabel('Nombre personalizado').fill('Circuito A');
    await form.getByLabel('Segundos').fill('75');
    await form.getByRole('button', { name: 'Guardar test' }).click();
    await expect(page.locator('.toast--error')).toHaveText('Los segundos van de 0 a 59.');
    await form.getByLabel('Segundos').fill('45');
    await form.getByRole('button', { name: 'Guardar test' }).click();
    await expect(form).toBeHidden();
    await expect(itemRow(page, 'Circuito A').locator('.item-val')).toHaveText('0:45');

    // Al repetirlo, el nombre libre viene puesto
    const own = await openTest(page, 'Circuito A');
    await own.getByRole('button', { name: 'Registrar test' }).click();
    await expect(form.getByLabel('Nombre personalizado')).toHaveValue('Circuito A');
  });

  test('atrás del navegador vuelve de la ficha a la lista en el móvil', async ({
    app: page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'En escritorio la lista está siempre al lado');
    await openTest(page, "Test Jim Vance 30'");
    await expect(page.locator('#hyrox-list')).toHaveCount(0);
    await page.goBack();
    await expect(itemRow(page, "Test Jim Vance 30'")).toBeFocused();
  });
});
