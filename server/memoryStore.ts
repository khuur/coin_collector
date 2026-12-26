import type { OpenStore } from './api.ts';

/** Shramba v pomnilniku za teste. Pisanje uspe le, če zapisa vmes ni spremenil nihče drug. */
export function memoryStore() {
  const records = new Map<string, { json: string; version: number }>();
  const open: OpenStore = <T>(name: string) => ({
    read() {
      const record = records.get(name);
      const data = record ? (JSON.parse(record.json) as T) : null;
      return Promise.resolve({ data, etag: record?.version });
    },
    write(data: T, etag: unknown) {
      const version = records.get(name)?.version;
      if (version !== etag) return Promise.resolve(false);
      records.set(name, { json: JSON.stringify(data), version: (version ?? 0) + 1 });
      return Promise.resolve(true);
    },
  });
  return { open, records };
}
