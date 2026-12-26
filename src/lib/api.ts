import type { CollectionResponse, ImportedItem } from '@shared/collection.ts';

export class ApiError extends Error {
  readonly status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const isOffline = (error: unknown) => error instanceof ApiError && error.status === null;
export const isUnauthorized = (error: unknown) => error instanceof ApiError && error.status === 401;
export const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Napaka.');

const TIMEOUT = 20_000;
const UPLOAD_TIMEOUT = 90_000; // velika slika na počasni povezavi

let saving = 0;
/** Ali je kaka sprememba še na poti na strežnik. */
export const isSaving = () => saving > 0;

async function request<T>(key: string, path: string, timeout = TIMEOUT, body?: object): Promise<T> {
  const headers = {
    authorization: `Bearer ${encodeURIComponent(key)}`,
    ...(body && { 'content-type': 'application/json' }),
  };
  const signal = AbortSignal.timeout(timeout);
  let response: Response;
  try {
    response = await fetch(
      `/api/${path}`,
      body ? { method: 'POST', headers, signal, body: JSON.stringify(body) } : { headers, signal },
    );
  } catch {
    if (signal.aborted) throw new ApiError('Strežnik ne odgovarja.', 408);
    throw new ApiError('Ni povezave z internetom.');
  }
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!response.ok || !data) {
    throw new ApiError(data?.error ?? 'Strežnik ne odgovarja.', response.status);
  }
  return data;
}

async function save(key: string, body: object, timeout?: number) {
  saving++;
  try {
    return await request<CollectionResponse>(key, 'collection', timeout, body);
  } finally {
    saving--;
  }
}

export interface PhotoFiles {
  /** Sličica za sezname. */
  photo: string;
  /** Velika slika za stran kovanca. */
  large: string;
}

export const api = {
  collection: (key: string) => request<CollectionResponse>(key, 'collection'),
  changeQuantity: (key: string, id: string, delta: 1 | -1) => save(key, { id, delta }),
  savePhoto: (key: string, id: string, files: PhotoFiles) =>
    save(key, { id, delta: 0, ...files }, UPLOAD_TIMEOUT),
  importItems: (key: string, items: ImportedItem[]) => save(key, { items }, UPLOAD_TIMEOUT),
  photo: async (key: string, id: string, version: number) =>
    (await request<{ photo: string }>(key, `photo?id=${id}&v=${version}`)).photo,
};
