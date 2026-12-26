import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { groupOf, type Coin } from '@shared/catalog.ts';
import { Button } from '@/components/Button.tsx';
import type { CheckState } from '@/features/check/checkState.ts';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { pageKey } from '@/routing/browserHistory.ts';
import { CHECK, coinPath, type CoinLinkState } from '@/routing/paths.ts';
import styles from './CoinDetails.module.css';
import { CoinHeading } from './CoinHeading.tsx';
import { CoinNumbers } from './CoinNumbers.tsx';
import { CoinPictures } from './CoinPictures.tsx';
import { useCoinStory } from './coinStories.ts';
import { GroupStrip } from './GroupStrip.tsx';
import { QuantityControl } from './QuantityControl.tsx';
import { Story } from './Story.tsx';
import { Verdict } from './Verdict.tsx';

interface Props extends CoinLinkState {
  coin: Coin;
}

/** Vse o enem kovancu. Na telefonu en stolpec, na računalniku slike levo in besedilo desno. */
export function CoinDetails({ coin, checked, trail }: Props) {
  const navigate = useNavigate();
  const { key } = useLocation();
  const { owns } = useCollection();
  const [ownedBefore] = useState(() => owns(coin));
  const [change, setChange] = useState<'added' | 'changed' | null>(null);
  const { story, failed } = useCoinStory(coin);
  const group = groupOf(coin);
  // Ko kovanec dodaš, je odgovor zastarel. Če dodajanje ne uspe, spet velja.
  const answer = change ? undefined : checked;
  const others = answer?.candidates.filter((id) => id !== coin.id) ?? [];

  // Ko je dodajanje shranjeno, postane to navadna stran kovanca, razen če si medtem že šel drugam.
  const onSaved = () => {
    if (!checked || pageKey() !== key) return;
    void navigate(coinPath(coin.id), { replace: true, state: { trail } });
  };
  const showOthers = () => {
    const state: CheckState = { candidates: others };
    void navigate(CHECK, { state });
  };

  return (
    <>
      {answer && <Verdict coin={coin} owned={ownedBefore} />}
      <div className={styles.layout}>
        <div className={styles.left}>
          <CoinPictures coin={coin} justAdded={change === 'added'} />
          <div className={styles.actions}>
            <QuantityControl
              coin={coin}
              onChange={(added) => setChange(added ? 'added' : 'changed')}
              onSaved={onSaved}
              onRejected={() => setChange(null)}
            />
            {others.length > 0 && (
              <Button variant="quiet" onClick={showOthers}>
                Ni pravi kovanec?
              </Button>
            )}
          </div>
        </div>
        <div className={styles.right}>
          <CoinHeading coin={coin} />
          <CoinNumbers coin={coin} pricePages={story?.pricePages} />
          {group && <GroupStrip group={group} current={coin} />}
          <Story coin={coin} story={story} failed={failed} />
        </div>
      </div>
    </>
  );
}
