import { enhancePhoto, type EnhancedPhoto } from './enhancePhoto.ts';

export type WorkerReply = { photo: EnhancedPhoto<ImageBitmap> } | { error: string };

const reply = (message: WorkerReply, transfer: Transferable[] = []) =>
  postMessage(message, { transfer });

addEventListener('message', ({ data }: MessageEvent<Blob>) => {
  enhancePhoto(data).then(
    (result) => {
      const better = (result.better as OffscreenCanvas).transferToImageBitmap();
      const plain = (result.plain as OffscreenCanvas).transferToImageBitmap();
      reply({ photo: { ...result, better, plain } }, [better, plain]);
    },
    (error: unknown) => reply({ error: String(error) }),
  );
});
