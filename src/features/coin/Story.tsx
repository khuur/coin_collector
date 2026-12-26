import type { ReactNode } from 'react';
import type { Coin } from '@shared/catalog.ts';
import { Disclosure } from '@/components/Disclosure.tsx';
import { ExternalLink } from '@/components/ExternalLink.tsx';
import type { CoinStory } from './coinStories.ts';
import { EDGE_INSCRIPTIONS } from './edgeInscriptions.ts';
import styles from './Story.module.css';

const DIMENSIONS = 'premer 25,75 mm, debelina 2,20 mm, masa 8,5 g';
const ecbPage = (year: number) =>
  `https://www.ecb.europa.eu/euro/coins/comm/html/comm_${year}.sl.html`;

interface Props {
  coin: Coin;
  story: CoinStory | undefined;
  failed: boolean;
}

/** Zgodba, zanimivosti in podrobnosti. */
export function Story({ coin, story, failed }: Props) {
  if (!story) {
    return (
      <section className={styles.story}>
        {failed && <p className={styles.muted}>Zgodba se naloži, ko bo na voljo internet.</p>}
      </section>
    );
  }
  const { trivia, watchFor, design } = story;
  return (
    <section className={styles.story}>
      {story.story.length > 0 && (
        <Chapter title="Zgodba">
          {story.story.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </Chapter>
      )}
      {trivia.length > 0 && (
        <Chapter title="Zanimivosti">
          <BulletList items={trivia} />
        </Chapter>
      )}
      <div className={styles.folds}>
        {watchFor.length > 0 && (
          <Disclosure title="Na kaj bodi pozoren">
            <BulletList items={watchFor} />
          </Disclosure>
        )}
        {design && (
          <Disclosure title="Kaj je na kovancu">
            <p>{design}</p>
          </Disclosure>
        )}
        <Disclosure title="Podrobnosti">
          <Facts coin={coin} story={story} />
        </Disclosure>
        <Disclosure title="Viri">
          <Sources coin={coin} sources={story.sources} />
        </Disclosure>
      </div>
    </section>
  );
}

function Chapter({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={styles.chapter}>
      <h2 className={styles.heading}>{title}</h2>
      {children}
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Facts({ coin, story }: { coin: Coin; story: CoinStory }) {
  const facts = [
    ['Izdan', story.issued],
    ['Avtor', story.author],
    ['Kovnica', story.mint],
    ['Serija', story.series],
    ['Napovedana naklada', story.plannedMintage?.toLocaleString('sl')],
    ['Napis na robu', story.edge ?? EDGE_INSCRIPTIONS[coin.country]],
    ['Mere', DIMENSIONS],
  ].filter(([, value]) => value);
  return (
    <dl className={styles.facts}>
      {facts.map(([name, value]) => (
        <div key={name} className={styles.fact}>
          <dt className={styles.muted}>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Sources({ coin, sources }: { coin: Coin; sources: CoinStory['sources'] }) {
  const all: CoinStory['sources'] = [...sources, ['ECB, slika in opis', ecbPage(coin.year)]];
  return (
    <>
      <ul className={styles.sources}>
        {all.map(([title, url]) => (
          <li key={url}>
            <ExternalLink href={url}>{title}</ExternalLink>
          </li>
        ))}
      </ul>
      <p className={styles.muted}>Vsebina Wikipedije je na voljo pod licenco CC BY-SA 4.0.</p>
    </>
  );
}
