import { getStore } from '@netlify/blobs';
import { handle } from '../../src/api.mjs';

export default async req => {
  const blobs = getStore({ name: 'kovanci', consistency: 'strong' });
  const store = {
    async read() {
      const r = await blobs.getWithMetadata('zbirka', { type: 'json' });
      return { data: r?.data ?? null, etag: r?.etag };
    },
    async write(data, etag) {
      return (await blobs.setJSON('zbirka', data, etag ? { onlyIfMatch: etag } : { onlyIfNew: true })).modified;
    },
  };
  return handle(req, { store, env: process.env });
};
export const config = { path: '/api/*' };
