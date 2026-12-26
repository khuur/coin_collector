import type { Page } from '@playwright/test';
import { drag, expect, takePhoto, test, type Collector } from './fixtures.ts';

const COIN = 'SI-2026-1';

async function choosePhoto(page: Page, open: () => Promise<void>, source?: string) {
  const photo = await takePhoto(page, COIN);
  await open();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: source ?? 'Izberi iz galerije' }).tap();
  await (await chooser).setFiles(photo);
  await expect(page.getByRole('dialog', { name: 'Uredi sliko' })).toBeVisible({ timeout: 20_000 });
}

const saved = (collector: Collector) =>
  expect(collector.toast).toHaveText('Slika je shranjena.', { timeout: 15_000 });

test('dodajanje, urejanje in zamenjava', async ({ collector, page }) => {
  await collector.add(COIN);
  await collector.open(`/kovanec/${COIN}`);
  const editor = page.getByRole('dialog', { name: 'Uredi sliko' });
  const angle = editor.locator('output').last();

  await choosePhoto(page, () => collector.button('Dodaj svojo sliko').tap(), 'Slikaj zdaj');
  // Kovanec je najden in že poravnan z uradno sliko: posnet je bil zasukan za 34°.
  await expect(editor.getByText('Kovanca nisem našel')).toHaveCount(0);
  await expect(angle).toHaveText(/^-3[2-7]°$/);
  const fits = await editor.evaluate((dialog) => dialog.scrollHeight <= dialog.clientHeight + 1);
  expect(fits).toBe(true);
  await collector.button('Shrani').tap();
  await saved(collector);
  const own = page.getByTestId('own-picture').getByRole('img');
  await expect
    .poll(() => own.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(900);
  const first = (await collector.items())[COIN]?.large ?? 0;

  await collector.button('Uredi').tap();
  await collector.button('Prekliči').tap();
  expect((await collector.items())[COIN]?.large).toBe(first);

  await collector.button('Uredi').tap();
  for (let i = 0; i < 3; i++) await collector.button('Zavrti za 1° v desno').tap();
  await expect(angle).toHaveText('3°');
  await collector.button('Povečaj za 1 odstotek').tap();
  await expect(editor.getByText('101 %')).toBeVisible();
  await collector.button('Shrani').tap();
  await expect.poll(async () => (await collector.items())[COIN]?.large).toBeGreaterThan(first);

  await saved(collector);
  await choosePhoto(page, () => collector.button('Zamenjaj').tap());
  await editor.getByText('Izvirna').tap();
  await collector.button('Shrani').tap();
  await saved(collector);
});

test('slika čez cel zaslon: dotik, razteg, poteg in nazaj', async ({ collector, page }) => {
  await collector.add(COIN);
  await collector.open(`/kovanec/${COIN}`);
  await choosePhoto(page, () => collector.button('Dodaj svojo sliko').tap());
  await collector.button('Shrani').tap();
  await saved(collector);

  await collector.button('Uradna slika čez cel zaslon').tap();
  const viewer = page.getByRole('dialog', { name: 'Slika kovanca' });
  const image = viewer.getByRole('img');
  const stage = await viewer.getByTestId('stage').boundingBox();
  if (!stage) throw new Error('Slike ni.');
  const [x, y] = [stage.x + stage.width / 2, stage.y + stage.height / 2];
  const position = () =>
    image.evaluate((element) => {
      const { a, e } = new DOMMatrix(getComputedStyle(element).transform);
      return { zoom: Math.round(a * 100) / 100, x: Math.round(e) };
    });

  await page.touchscreen.tap(x - 60, y - 40);
  await expect.poll(position).toEqual({ zoom: 2.5, x: 90 }); // točka pod prstom ostane na mestu
  await page.touchscreen.tap(x, y);
  await expect.poll(position).toEqual({ zoom: 1, x: 0 });

  await drag(
    page,
    [
      [x - 50, y],
      [x - 130, y],
    ],
    [
      [x + 50, y],
      [x + 130, y],
    ],
  );
  await expect.poll(async () => (await position()).zoom).toBeGreaterThan(2.2);
  await drag(page, [
    [x, y],
    [x + 60, y],
  ]);
  await expect.poll(async () => (await position()).x).toBeGreaterThan(40);
  await page.touchscreen.tap(x, y);
  await expect.poll(position).toEqual({ zoom: 1, x: 0 });

  await drag(page, [
    [x + 80, y],
    [x - 60, y],
  ]);
  await expect(image).toHaveAttribute('alt', 'Moja slika');
  await page.touchscreen.tap(x, y); // dotik takoj po potegu ni izgubljen
  await expect.poll(async () => (await position()).zoom).toBe(2.5);
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(stage.x + 20, stage.y + 20);
  await expect(viewer).toHaveCount(0);
});

test('slika v seznamu ima oznako', async ({ collector, page }) => {
  await collector.add(COIN, 'MC-2007-1');
  await collector.open(`/kovanec/${COIN}`);
  await choosePhoto(page, () => collector.button('Dodaj svojo sliko').tap());
  await collector.button('Shrani').tap();
  await saved(collector);
  await collector.button('Nazaj').tap();
  await expect(page.getByTitle('Imaš svojo sliko')).toHaveCount(1);
});

test('pripravo slike je mogoče preklicati', async ({ collector, page }) => {
  await collector.add(COIN);
  await collector.open(`/kovanec/${COIN}`);
  const { promise: released, resolve: release } = Promise.withResolvers<undefined>();
  await page.route('**/assets/photoDraft-*.js', async (route) => {
    await released;
    await route.continue();
  });
  const photo = await takePhoto(page, COIN);
  await collector.button('Dodaj svojo sliko').tap();
  const chooser = page.waitForEvent('filechooser');
  await collector.button('Izberi iz galerije').tap();
  await (await chooser).setFiles(photo);
  const waiting = page.getByRole('dialog', { name: 'Pripravljam sliko' });
  await expect(waiting).toBeVisible();
  await collector.button('Prekliči').tap();
  await expect(waiting).toBeHidden();
  release(undefined);
  await page.waitForTimeout(1500);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
