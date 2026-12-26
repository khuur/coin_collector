import type { Coin } from '@shared/catalog.ts';
import { createResource, useResource } from '@/lib/resource.ts';

/** Zapis v public/info/<leto>.json. Kratka imena polj so razložena v README. */
interface RawStory {
  t?: string;
  d?: string;
  s?: string[];
  z?: string[];
  n?: string[];
  a?: string;
  k?: string;
  r?: string;
  e?: string;
  m?: number;
  p?: string | Partial<Record<string, string>>;
  v?: [title: string, url: string][];
  /** Skupna izdaja: skupni del zgodbe je zapisan pod '*'. */
  j?: 1;
}

export interface CoinStory {
  story: string[];
  trivia: string[];
  watchFor: string[];
  design?: string;
  issued?: string;
  author?: string;
  mint?: string;
  series?: string;
  plannedMintage?: number;
  edge?: string;
  /** Stran kovanca v ceniku; pri nemških za vsako kovnico posebej. */
  pricePages?: RawStory['p'];
  sources: [title: string, url: string][];
}

/** Zgodbe enega leta po oznaki kovanca. */
export type RawStories = Partial<Record<string, RawStory>>;

const storiesByYear = createResource<Map<string, CoinStory>>(async (year) => {
  const response = await fetch(`/info/${year}.json`);
  if (!response.ok) throw new Error(`Zgodb za leto ${year} ni mogoče naložiti.`);
  return storiesOf((await response.json()) as RawStories);
});

function toStory(own: RawStory, shared: RawStory = {}): CoinStory {
  const raw = { ...shared, ...own };
  return {
    story: raw.s ?? [],
    trivia: [...(own.z ?? []), ...(shared.z ?? [])],
    watchFor: raw.n ?? [],
    design: raw.d,
    issued: raw.t,
    author: raw.a,
    mint: raw.k,
    series: raw.r,
    plannedMintage: raw.m,
    edge: raw.e,
    pricePages: raw.p,
    sources: raw.v ?? [],
  };
}

export function storiesOf({ '*': shared, ...own }: RawStories): Map<string, CoinStory> {
  return new Map(
    Object.entries(own).flatMap(([id, raw]) =>
      raw ? [[id, toStory(raw, raw.j && shared)] as const] : [],
    ),
  );
}

/** Besedila so po letih v ločenih datotekah, da se naloži le potrebno. */
export function useCoinStory(coin: Coin) {
  const { data, failed } = useResource(storiesByYear, String(coin.year));
  return { story: data?.get(coin.id), failed };
}
