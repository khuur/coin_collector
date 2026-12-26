import type { Picture } from './canvas.ts';
import type { WorkerReply } from './enhance.worker.ts';
import { enhancePhoto, type EnhancedPhoto } from './enhancePhoto.ts';

/** Izboljša sliko, ne da bi stran med računanjem zamrznila. Preklic računanje ustavi. */
export async function enhanceInBackground(
  file: Blob,
  signal: AbortSignal,
): Promise<EnhancedPhoto<Picture>> {
  if (typeof OffscreenCanvas === 'undefined') return enhancePhoto(file);
  signal.throwIfAborted();
  const worker = new Worker(new URL('./enhance.worker.ts', import.meta.url), { type: 'module' });
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<WorkerReply>) => {
        if ('photo' in data) resolve(data.photo);
        else reject(new Error(data.error));
      };
      worker.onerror = (event) => reject(new Error(event.message));
      signal.addEventListener('abort', () => reject(new Error('Preklicano.')));
      worker.postMessage(file);
    });
  } finally {
    worker.terminate();
  }
}
