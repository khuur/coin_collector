import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const SOURCE = new URL('../src/serviceWorker.js', import.meta.url);
/** Poleg zgrajenih datotek je brez interneta na voljo še to iz mape public. */
const STATIC =
  /^(assets|flags|font)\/.+\.(js|css|svg|woff2)$|^(manifest\.webmanifest|icon-192\.png)$/;

/** Ob gradnji zapiše dist/sw.js s seznamom datotek in oznako različice, izračunano iz njihove vsebine. */
export function serviceWorker(): Plugin {
  return {
    name: 'kovanci:service-worker',
    apply: 'build',
    writeBundle: {
      order: 'post',
      async handler({ dir = 'dist' }) {
        const names = (await readdir(dir, { recursive: true }))
          .map((name) => name.replaceAll('\\', '/'))
          .filter((name) => STATIC.test(name))
          .sort();
        const source = await readFile(SOURCE, 'utf8');
        const hash = createHash('sha256').update(source);
        for (const name of ['index.html', ...names])
          hash.update(name).update(await readFile(join(dir, name)));
        const shell = ['/', ...names.map((name) => `/${name}`)];
        await writeFile(
          join(dir, 'sw.js'),
          source
            .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 10)))
            .replace("['__SHELL__']", JSON.stringify(shell)),
        );
      },
    },
  };
}
