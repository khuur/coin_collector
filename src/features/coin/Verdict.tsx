import type { Coin } from '@shared/catalog.ts';
import { Icon } from '@/components/Icon.tsx';
import { RARITY_LABEL, rarityOf } from '@/domain/rarity.ts';
import { cx } from '@/lib/cx.ts';
import styles from './Verdict.module.css';

interface Props {
  coin: Coin;
  /** Ali si ga imel v trenutku, ko si ga preveril. */
  owned: boolean;
}

/** Odgovor na vprašanje, ali kovanec že imaš. */
export function Verdict({ coin, owned }: Props) {
  const rarity = RARITY_LABEL[rarityOf(coin)];

  let kind: 'owned' | 'rare' | 'take' = 'take';
  let answer = 'Vzemi, tega še nimaš';
  if (owned) {
    kind = 'owned';
    answer = 'Tega že imaš';
  } else if (rarity) {
    kind = 'rare';
    answer = `Vzemi, ${rarity.toLowerCase()} je`;
  }
  return (
    <div role="status" className={cx(styles.verdict, styles[kind])}>
      <Icon name={owned ? 'check' : 'plus'} />
      <b>{answer}</b>
    </div>
  );
}
