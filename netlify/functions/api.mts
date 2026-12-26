import { getStore } from '@netlify/blobs';
import { handle, type OpenStore } from '../../server/api.ts';

export default (request: Request) => {
  const blobs = getStore({ name: 'kovanci', consistency: 'strong' });
  const open: OpenStore = <T,>(name: string) => ({
    async read() {
      const result = await blobs.getWithMetadata(name, { type: 'json' });
      return { data: (result?.data ?? null) as T | null, etag: result?.etag };
    },
    async write(data: T, etag: unknown) {
      const condition =
        typeof etag === 'string' ? { onlyIfMatch: etag } : { onlyIfNew: true as const };
      return (await blobs.setJSON(name, data, condition)).modified;
    },
  });
  return handle(request, open);
};

export const config = { path: '/api/*' };
