import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { OpenStore } from './api.ts';

const isMissing = (error: unknown) => (error as NodeJS.ErrnoException).code === 'ENOENT';

/** Shramba v mapi: vsak zapis je ena datoteka JSON. */
export async function fileStore(directory: string): Promise<OpenStore> {
  await mkdir(directory, { recursive: true });
  const revisions = new Map<string, number>();

  return <T>(name: string) => {
    const file = join(directory, `${name}.json`);
    const revision = () => revisions.get(name) ?? 0;
    return {
      async read() {
        const etag = revision();
        try {
          return { data: JSON.parse(await readFile(file, 'utf8')) as T, etag };
        } catch (error) {
          if (isMissing(error)) return { data: null, etag };
          throw error;
        }
      },
      async write(data: T, etag: unknown) {
        if (etag !== revision()) return false;
        revisions.set(name, revision() + 1);
        await writeFile(`${file}.tmp`, JSON.stringify(data));
        await rename(`${file}.tmp`, file);
        return true;
      },
    };
  };
}
