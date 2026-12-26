import { coins } from '../shared/catalog.ts';
import { COLLECTION, drag, expect, scrollTop, test } from './fixtures.ts';

const listed = coins.filter((coin) => coin.hasImage).length;

test('prijava, prazna zbirka in zamenjava ključa', async ({ collector, page }) => {
  await page.goto('/');
  await page.getByLabel('Tvoj ključ').fill(collector.key);
  await collector.button('Odpri zbirko').tap();
  await expect(collector.title('Moja zbirka')).toBeVisible();
  await expect(collector.progress).toHaveText(`0 od ${listed}`);
  await collector.button('Zamenjaj ključ').tap();
  await collector.button('Zamenjaj').tap();
  await expect(page.getByLabel('Tvoj ključ')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Preveri kovanec' })).toBeHidden();
});

test('nazaj se vrne na isto mesto, tudi po osvežitvi', async ({ collector, page }) => {
  await collector.add(...COLLECTION);
  await collector.open();
  await expect(collector.progress).toContainText(`${COLLECTION.length} od ${listed}`);
  const tile = collector.tiles.nth(80);
  await tile.scrollIntoViewIfNeeded();
  const position = await scrollTop(page);
  expect(position).toBeGreaterThan(1000);

  await tile.tap();
  await expect(collector.button('Dodaj v zbirko')).toBeVisible();
  await expect.poll(() => scrollTop(page)).toBe(0);
  await expect(page).toHaveTitle(/ – Kovanci$/);
  await page.goBack();
  await expect(collector.title('Moja zbirka')).toBeVisible();
  await expect(page).toHaveTitle('Kovanci');
  await expect.poll(() => scrollTop(page)).toBe(position);

  await page.goForward();
  await page.reload();
  await collector.button('Nazaj').tap();
  await expect(collector.title('Moja zbirka')).toBeVisible();
  await expect.poll(() => scrollTop(page)).toBe(position);
});

test('neposredna povezava na kovanec; nazaj odpre zbirko', async ({ collector, page }) => {
  await collector.open('/kovanec/SI-2022-1');
  await expect(collector.title(/Plečnik/)).toBeVisible();
  await expect(page).toHaveTitle(/Plečnik/);
  await expect(page.getByRole('heading', { name: 'Zgodba' })).toBeVisible();
  await collector.button('Nazaj').tap();
  await expect(collector.title('Moja zbirka')).toBeVisible();
});

test('podskupina: seznam, dodajanje in trak na strani kovanca', async ({ collector, page }) => {
  await collector.add('DE-2006-1', 'DE-2014-1');
  await collector.open();
  await page.getByLabel('Išči po zbirki').fill('zvezne dežele');
  await page.locator('a[data-group="de1"]').tap();
  await expect(collector.progress).toHaveText('2 od 17');
  await expect(collector.tiles).toHaveCount(17);

  await collector.tile('DE-2009-1').tap();
  const strip = page.getByRole('region', { name: 'Podskupina' });
  await expect(strip.getByRole('link')).toHaveCount(18); // naslov in 17 kovancev
  await page.evaluate(() => scrollTo(0, 400));
  await expect(strip.locator('[aria-current]')).toBeInViewport({ ratio: 0.5 });
  await collector.button('Dodaj v zbirko').tap();
  await expect(strip).toContainText('3/17');

  await strip.getByRole('link', { name: /Neuschwanstein/ }).tap();
  await expect(collector.title(/Neuschwanstein/)).toBeVisible();
  await collector.button('Nazaj').tap();
  await expect(collector.progress).toHaveText('3 od 17');
  await collector.button('Nazaj').tap();
  await expect(page.getByLabel('Išči po zbirki')).toHaveValue('zvezne dežele');
});

test.describe('listanje med kovanci', () => {
  test('poteg vstran, pokončni poteg le drsi', async ({ collector, page }) => {
    await collector.add(...COLLECTION);
    await collector.open();
    const order = await collector.tiles.evaluateAll((tiles) =>
      tiles.map((tile) => tile.getAttribute('data-coin') ?? ''),
    );
    const at = (index: number) => expect(page).toHaveURL(new RegExp(`/${order[index]}$`));
    const settled = () =>
      expect.poll(() => page.evaluate(() => document.getAnimations().length + scrollY * 0)).toBe(0);

    await collector.tile(order[2]).tap();
    await at(2);
    await settled();
    await drag(page, [
      [330, 300],
      [120, 300],
    ]);
    await at(3);
    await settled();
    await drag(page, [
      [330, 300],
      [120, 300],
    ]);
    await at(4);
    await settled();
    await drag(page, [
      [100, 300],
      [320, 300],
    ]);
    await at(3);
    await settled();
    await drag(page, [
      [200, 300],
      [170, 300],
    ]); // prekratek
    await settled();
    await at(3);
    await drag(page, [
      [300, 600],
      [230, 300],
    ]);
    await expect.poll(() => scrollTop(page)).toBeGreaterThan(50);
    await at(3);

    // Takoj po potegu dotik deluje.
    await page.evaluate(() => scrollTo(0, 0));
    await drag(page, [
      [330, 300],
      [120, 300],
    ]);
    await at(4);
    await collector.button('Naslednji kovanec').tap();
    await at(5);
  });

  test('nazaj med animacijo te ne odpelje na naslednji kovanec', async ({ collector, page }) => {
    await collector.open();
    await collector.tiles.nth(3).tap();
    await expect(collector.button('Naslednji kovanec')).toBeVisible();
    await page.evaluate(() => {
      document.querySelector<HTMLElement>('[aria-label="Naslednji kovanec"]')?.click();
      history.back();
    });
    await expect(collector.title('Moja zbirka')).toBeVisible();
    await page.waitForTimeout(400); // animacija traja 110 ms
    await expect(page).toHaveURL('/');
  });

  test('ob menjavi kovanca s tipkovnico gumb obdrži fokus', async ({ collector, page }) => {
    await collector.open('/kovanec/SI-2022-1');
    await collector.button('Naslednji kovanec').press('Enter');
    await expect(page).not.toHaveURL(/SI-2022-1$/);
    await expect(collector.button('Naslednji kovanec')).toBeFocused();
  });

  test('po daljšem listanju se seznam odpre pri zadnjem kovancu', async ({ collector, page }) => {
    await collector.open();
    const order = await collector.tiles.evaluateAll((tiles) =>
      tiles.map((tile) => tile.getAttribute('data-coin') ?? ''),
    );
    await collector.tile(order[0]).tap();
    await expect(collector.button('Prejšnji kovanec')).toBeDisabled();
    let last = '';
    for (let step = 0; step < 15; step++) {
      last = page.url();
      await page.keyboard.press('ArrowRight');
      await expect(page).not.toHaveURL(last);
    }
    last = page.url().split('/').at(-1) ?? '';
    await page.goBack();
    await expect(collector.title('Moja zbirka')).toBeVisible();
    const target = collector.tile(last);
    if (await target.count()) await expect(target).toBeInViewport({ ratio: 1 });
    else expect(await scrollTop(page)).toBeGreaterThan(0); // kovanec je v kupu podskupine
  });
});

test('razvrstitev manjkajočih si zapomni', async ({ collector, page }) => {
  await collector.open();
  await page.getByText('Redkost', { exact: true }).tap();
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'Zelo redki',
    'Redki',
    'Pogostejši',
  ]);
  await expect(collector.tiles).toHaveCount(listed);
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Redkost' })).toBeChecked();
});

test('izbira države', async ({ collector, page }) => {
  await collector.add(...COLLECTION);
  await collector.open();
  await collector.button('Država: Vse države').tap();
  await expect(page.getByRole('dialog').getByRole('button')).toHaveCount(26); // 24 držav, vse, prekliči
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Nemčija/ })
    .tap();
  await expect(collector.progress).toContainText(/^3 od 3\d/);
  await expect(page.getByText('Država', { exact: true })).toHaveCount(0);
});
