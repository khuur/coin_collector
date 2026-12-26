import { expect, test } from './fixtures.ts';

const reply = (country: string, year: number, design: string) =>
  `\`\`\`\nVRSTA: spominski\nDRŽAVA: ${country}\nLETO: ${year}\nMOTIV: ${design}\nNAPISI: ?\n\`\`\``;

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('en dotik: prilepi odgovor, dodaj, nazaj', async ({ collector, page }) => {
  await collector.add('DE-2019-2');
  await collector.open();
  const check = page.getByRole('link', { name: 'Preveri kovanec' });
  const box = await check.boundingBox();
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  expect(width - (box?.x ?? 0) - (box?.width ?? 0)).toBeLessThan(24);
  expect(height - (box?.y ?? 0) - (box?.height ?? 0)).toBeLessThan(24);

  await check.tap();
  await collector.button('Kopiraj navodilo').tap();
  await expect(collector.toast).toContainText('Kopirano');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^V tem pogovoru/);

  const paste = async (text: string) => {
    await page.evaluate((value) => navigator.clipboard.writeText(value), text);
    await collector.button('Prilepi Claudov odgovor').tap();
  };
  await paste(reply('DE', 2019, '70 let Bundesrata'));
  await expect(page.getByText('Tega že imaš')).toBeVisible();
  await expect(collector.title(/Bundesrat/)).toBeVisible();

  await check.tap();
  await expect(collector.button('Kopiraj navodilo')).toBeHidden(); // navodilo je le prvič razprto
  await paste(reply('LT', 2022, 'Suvalkija'));
  await expect(page.getByText(/^Vzemi/)).toBeVisible();
  await collector.button('Dodaj v zbirko').tap();
  await expect(page.getByText(/^Vzemi/)).toHaveCount(0);
  await expect(collector.button('Dodaj svojo sliko')).toBeVisible();
  await expect.poll(async () => (await collector.items())['LT-2022-1']?.qty).toBe(1);
});

test('kandidati in iskanje preživijo vračanje', async ({ collector, page }) => {
  await collector.open('/preveri');
  const field = page.getByRole('textbox');
  await field.fill('DRŽAVA: ?\nLETO: 2022\nMOTIV: program Erasmus');
  await expect(page.getByRole('heading', { name: 'Kateri je pravi?' })).toBeVisible();
  const count = await collector.tiles.count();
  await collector.tiles.first().tap();
  await expect(page.getByText(/^Vzemi/)).toBeVisible();
  await page.goBack();
  await expect(collector.tiles).toHaveCount(count);

  await field.fill('slovenija 2022');
  await expect(collector.tiles).toHaveCount(2);
  await collector.tiles.nth(1).tap();
  await expect(page.getByText(/^Vzemi/)).toBeVisible();
  await expect(collector.button('Ni pravi kovanec?')).toHaveCount(0);
  await page.goBack();
  await expect(field).toHaveValue('slovenija 2022');
});

test('brez dovoljenja za odložišče pokaže, kako prilepiti ročno', async ({ collector, page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.readText = () => Promise.reject(new Error('zavrnjeno'));
  });
  await collector.open('/preveri');
  await collector.button('Prilepi Claudov odgovor').tap();
  await expect(page.getByText('Pridrži prst v polju zgoraj')).toBeVisible();
  await expect(page.getByRole('textbox')).toBeFocused();
});

test('kovanec brez uradne slike', async ({ collector, page }) => {
  await collector.open('/kovanec/IE-2026-1');
  await expect(page.getByText('Uradne slike še ni')).toBeVisible();
});
