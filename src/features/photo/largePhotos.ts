import { api } from '@/lib/api.ts';
import { createResource } from '@/lib/resource.ts';

/** Velike lastne slike. Naložimo jih šele na strani kovanca. */
export const largePhotoKey = (key: string, coinId: string, version: number) =>
  JSON.stringify([key, coinId, version]);

export const largePhotos = createResource((resourceKey) =>
  api.photo(...(JSON.parse(resourceKey) as [string, string, number])),
);
