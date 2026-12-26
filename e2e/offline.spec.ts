import type { Page } from '@playwright/test';
import { COLLECTION, expect, scrollTop, test } from './fixtures.ts';

test.describe('brez interneta', () => {
  test.use({ serviceWorkers: 'allow' });

  test('zbirka in že odprte zgodbe delujejo', async ({ collector, page }) => {
    await collector.add(...COLLECTION);
    await collector.open();
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(1);
    await page.reload();
    await collector.tile('SI-2025-1').tap();
    await expect(page.getByRole('heading', { name: 'Zgodba' })).toBeVisible();
    await page.waitForLoadState('networkidle');

    await page.context().setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Zgodba' })).toBeVisible();
    await collector.button('Dodaj kos').tap();
    await expect(collector.toast).toHaveText('Brez interneta zbirke ni mogoče spremeniti.');
    await expect(page.getByLabel('Število kosov')).toHaveText('1');
    await collector.button('Nazaj').tap();
    await expect(collector.progress).toContainText(`${COLLECTION.length} od`);
    // Naslov, ki še ni bil odprt, prav tako odpre aplikacijo.
    await page.goto('/preveri');
    await expect(collector.title('Preveri kovanec')).toBeVisible();
  });
});

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const slowDown = (page: Page, ms: number) =>
  page.route('**/api/**', async (route) => {
    await delay(ms);
    await route.continue();
  });

test('zbirka se pokaže pred odgovorom strežnika', async ({ collector, page }) => {
  await collector.add(...COLLECTION);
  await collector.open();
  await slowDown(page, 3000);
  await page.reload({ waitUntil: 'commit' });
  await expect(collector.tile('SI-2025-1')).toBeVisible({ timeout: 2500 });
});

test('dodajanje ne čaka na počasen strežnik', async ({ collector, page }) => {
  await collector.open('/kovanec/SI-2025-1');
  await slowDown(page, 1500);
  await collector.button('Dodaj v zbirko').tap();
  await expect(page.getByLabel('Število kosov')).toHaveText('1', { timeout: 700 });
  await collector.button('Dodaj kos').tap();
  await expect(page.getByLabel('Število kosov')).toHaveText('2', { timeout: 700 });
  await expect.poll(async () => (await collector.items())['SI-2025-1']?.qty).toBe(2);
});

test('zakasnel odgovor ne prepiše nove spremembe', async ({ collector, page }) => {
  await collector.add('SI-2025-1');
  await collector.open('/kovanec/SI-2025-1');
  await expect(page.getByLabel('Število kosov')).toHaveText('1');
  let isFirst = true;
  await page.route('**/api/collection', async (route) => {
    if (route.request().method() !== 'GET' || !isFirst) {
      await route.continue();
      return;
    }
    isFirst = false;
    const response = await route.fetch();
    await delay(1500);
    await route.fulfill({ response });
  });
  const late = page.waitForResponse(
    (response) =>
      response.request().method() === 'GET' && response.url().endsWith('/api/collection'),
  );
  await page.reload();
  await collector.button('Dodaj kos').tap();
  await late;
  await delay(200);
  await expect(page.getByLabel('Število kosov')).toHaveText('2');
});

test('sprememba z druge naprave pride sama in ne premakne strani', async ({ collector, page }) => {
  await collector.add(...COLLECTION);
  await collector.open();
  await collector.add('MT-2011-1');
  await slowDown(page, 1000);
  await page.reload();
  await page.evaluate(() => scrollTo(0, 300));
  await expect(collector.progress).toContainText(`${COLLECTION.length + 1} od`);
  expect(await scrollTop(page)).toBe(300);
});
