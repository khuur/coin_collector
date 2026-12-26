import { COLLECTION, expect, test } from './fixtures.ts';

const REPLY = 'VRSTA: spominski\nDRŽAVA: DE\nLETO: 2019\nMOTIV: 70 let Bundesrata';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('Ctrl+V deluje v polju in kjer koli na strani', async ({ collector, page }) => {
  await collector.open();
  await page.evaluate((text) => navigator.clipboard.writeText(text), REPLY);
  for (const inField of [true, false]) {
    await page.getByRole('link', { name: 'Preveri kovanec' }).click();
    const field = page.getByRole('textbox');
    await expect(field).toBeFocused();
    if (!inField) await field.blur();
    await page.keyboard.press('Control+V');
    await expect(collector.title(/Bundesrat/)).toBeVisible();
  }
});

test('tipkovnica: puščice listajo, Esc zapre sliko in ne strani', async ({ collector, page }) => {
  await collector.add(...COLLECTION);
  await collector.open('/kovanec/SI-2025-1');
  await page.getByRole('button', { name: 'Uradna slika čez cel zaslon' }).focus();
  await page.keyboard.press('Enter');
  const viewer = page.getByRole('dialog');
  await expect(viewer).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/SI-2025-1$/);
  await page.keyboard.press('Escape');
  await expect(viewer).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Uradna slika čez cel zaslon' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page).not.toHaveURL(/SI-2025-1$/);
});

test('na širokem zaslonu so slike ob besedilu', async ({ collector, page }) => {
  await collector.open('/kovanec/SI-2025-1');
  const picture = await page.getByRole('img', { name: 'Uradna slika' }).boundingBox();
  const title = await collector.title(/./).boundingBox();
  expect((picture?.x ?? 0) + (picture?.width ?? 0)).toBeLessThan(title?.x ?? 0);
});
