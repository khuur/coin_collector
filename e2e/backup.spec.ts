import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { COLLECTION, Collector, expect, takePhoto, test } from './fixtures.ts';

async function importFiles(collector: Collector, files: string[]) {
  const { page } = collector;
  await collector.button('Izvoz in uvoz').tap();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /^Uvozi/ }).tap();
  await (await chooser).setFiles(files);
}
const exportAll = async (page: Page) => {
  await page.getByRole('button', { name: 'Izvoz in uvoz' }).tap();
  await page.getByRole('button', { name: /^Izvozi/ }).tap();
};

test('izvožena zbirka se v drugi zbirki uvozi enaka', async ({
  collector,
  page,
  browser,
}, info) => {
  await collector.open();
  await exportAll(page);
  await expect(collector.toast).toHaveText('Zbirka je še prazna.');

  await collector.add(...COLLECTION, 'DE-2006-1', 'IE-2026-1');
  await page.goto('/kovanec/SI-2025-1');
  await page
    .locator('input[type=file]')
    .last()
    .setInputFiles(await takePhoto(page, 'SI-2025-1'));
  await collector.button('Shrani').tap({ timeout: 20_000 });
  await expect(collector.toast).toHaveText('Slika je shranjena.', { timeout: 15_000 });
  await collector.button('Nazaj').tap();

  const download = page.waitForEvent('download');
  await exportAll(page);
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^kovanci-\d{4}-\d\d-\d\d\.zip$/);
  const archive = info.outputPath('kovanci.zip');
  await file.saveAs(archive);
  // Datoteko mora prebrati tudi drug program.
  const script =
    'import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;z.extractall(sys.argv[2])';
  execFileSync('python3', ['-I', '-c', script, archive, info.outputPath('zip')]);
  const table = readFileSync(info.outputPath('zip/zbirka.csv'), 'utf8');
  expect(table.trim().split('\r\n')).toHaveLength(COLLECTION.length + 2);

  const other = new Collector(await (await browser.newContext(info.project.use)).newPage());
  await other.open();
  await importFiles(other, [archive]);
  await expect(other.page.getByText(`Kovancev: ${COLLECTION.length + 1}, slik: 1.`)).toBeVisible();
  await other.button('Uvozi').tap();
  await expect(other.toast).toHaveText('Zbirka je uvožena.', { timeout: 20_000 });
  const summary = async (from: Collector) =>
    Object.entries(await from.items())
      .map(([id, item]) => `${id} ${item?.qty} ${item?.added}`)
      .sort();
  expect(await summary(other)).toEqual(await summary(collector));
  expect((await other.largePhoto('SI-2025-1')) === (await collector.largePhoto('SI-2025-1'))).toBe(
    true,
  );

  // Popravljena tabela brez slik: število kosov se spremeni, slika ostane.
  const edited = info.outputPath('zbirka.csv');
  writeFileSync(edited, table.replaceAll(';1;', ';4;'));
  await importFiles(other, [edited]);
  await other.button('Uvozi').tap();
  await expect(other.page.getByText('4×').first()).toBeVisible();
  await expect(other.page.getByTitle('Imaš svojo sliko')).toHaveCount(1);
  await other.page.context().close();
});

test('pokvarjene datoteke in prekinjen izvoz povedo, kaj je narobe', async ({
  collector,
  page,
}, info) => {
  await collector.add('SI-2025-1');
  await collector.open();
  const broken = info.outputPath('pokvarjen.zip');
  writeFileSync(broken, 'PK\x03\x04 pokvarjeno');
  await importFiles(collector, [broken]);
  await expect(collector.toast).toHaveText('Datoteke ZIP ni mogoče prebrati.');
  const table = info.outputPath('tabela.csv');
  writeFileSync(table, 'ime;leto\na;1');
  await importFiles(collector, [table]);
  await expect(collector.toast).toContainText('oznaka');

  await page.route('**/official/big/**', (route) => route.abort());
  await exportAll(page);
  await expect(collector.toast).toContainText('Izvoz ni uspel.');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
