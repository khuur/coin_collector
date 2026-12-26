import { randomUUID } from 'node:crypto';
import { test as base, expect, type Page } from '@playwright/test';
import type { CollectionResponse, Items } from '../shared/collection.ts';

export { expect };

/** Dovolj raznolika zbirka: podskupine, redki in pogosti kovanci. */
export const COLLECTION = [
  'SI-2025-1',
  'DE-2014-1',
  'SI-2023-1',
  'DE-2021-1',
  'GR-2017-2',
  'DE-2006-1',
  'IT-2013-1',
  'FR-2024-1',
  'SI-2022-1',
];

/** Uporabnik s svojo zbirko na strežniku. */
export class Collector {
  readonly key = `e2e-${randomUUID()}`;
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  private async request(path: string, body?: object) {
    const headers = { authorization: `Bearer ${this.key}` };
    const { request } = this.page.context();
    const response = body
      ? await request.post(`/api/${path}`, { headers, data: body })
      : await request.get(`/api/${path}`, { headers });
    expect(response.ok()).toBe(true);
    return (await response.json()) as unknown;
  }

  async add(...ids: string[]) {
    for (const id of ids) await this.request('collection', { id, delta: 1 });
  }

  async items(): Promise<Items> {
    return ((await this.request('collection')) as CollectionResponse).items;
  }

  async largePhoto(id: string) {
    return ((await this.request(`photo?id=${id}`)) as { photo: string }).photo;
  }

  /** Odpre stran kot že prijavljen uporabnik. */
  async open(path = '/') {
    await this.page.addInitScript((key) => {
      if (!localStorage.getItem('kljuc')) localStorage.setItem('kljuc', JSON.stringify(key));
    }, this.key);
    await this.page.goto(path);
    await expect(this.page.getByRole('heading', { level: 1 })).toBeVisible();
  }

  // Zbirka je med ogledom kovanca skrita, a ostane v dokumentu, zato štejejo le vidni elementi.
  tile(id: string) {
    return this.page.locator(`a[data-coin="${id}"]:visible`);
  }
  get tiles() {
    return this.page.locator('a[data-coin]:visible');
  }
  get progress() {
    return this.page.getByTestId('progress').filter({ visible: true });
  }
  get toast() {
    return this.page.locator('#root > [role=status]');
  }
  title(name: string | RegExp) {
    return this.page.getByRole('heading', { level: 1, name });
  }
  button(name: string | RegExp) {
    return this.page.getByRole('button', { name, exact: true });
  }
}

export const test = base.extend<{ collector: Collector }>({
  collector: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
    page.on('console', (message) => {
      const isNetwork = /Failed to load resource|ERR_/.test(message.text());
      if (message.type() === 'error' && !isNetwork) errors.push(message.text());
    });
    await use(new Collector(page));
    expect(errors, 'napake v konzoli').toEqual([]);
  },
});

/** Slika, kot bi jo posnel telefon: zasukan kovanec nekje na mizi. */
export async function takePhoto(page: Page, coinId: string, name = 'kovanec.jpg') {
  const base64 = await page.evaluate(async (id) => {
    const image = new Image();
    image.src = `/official/big/${id}.webp`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1500;
    canvas.height = 2000;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Platna ni.');
    context.fillStyle = '#5b4a3c';
    context.fillRect(0, 0, 1500, 2000);
    context.translate(700, 1100);
    context.rotate(0.6);
    context.beginPath();
    context.arc(0, 0, 500, 0, 2 * Math.PI);
    context.clip();
    context.drawImage(image, -500, -500, 1000, 1000);
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, coinId);
  return { name, mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
}

type Point = [x: number, y: number];

/** Dotiki z enim ali več prsti; vsak prst potuje od prve do druge točke. */
export async function drag(page: Page, ...fingers: [from: Point, to: Point][]) {
  const STEPS = 8;
  const client = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', progress = 0) =>
    client.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : fingers.map(([[x1, y1], [x2, y2]], id) => ({
              id,
              x: x1 + (x2 - x1) * progress,
              y: y1 + (y2 - y1) * progress,
            })),
    });
  await touch('touchStart');
  for (let step = 1; step <= STEPS; step++) await touch('touchMove', step / STEPS);
  await touch('touchEnd');
  await client.detach();
}

export const scrollTop = (page: Page) => page.evaluate(() => Math.round(scrollY));
