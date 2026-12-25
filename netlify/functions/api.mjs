import { getStore } from '@netlify/blobs';
import { handle } from '../../src/api.mjs';

export default async req => {
  const blobs = getStore({ name: 'kovanci', consistency: 'strong' });
  const open = name => ({
    async read() {
      const r = await blobs.getWithMetadata(name, { type: 'json' });
      return { data: r?.data ?? null, etag: r?.etag };
    },
    async write(data, etag) {
      return (await blobs.setJSON(name, data, etag ? { onlyIfMatch: etag } : { onlyIfNew: true })).modified;
    },
  });
  return handle(req, { open });
};
export const config = { path: '/api/*' };
