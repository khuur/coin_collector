import { useLocation, useNavigate, useParams } from 'react-router';
import { findCoin } from '@shared/catalog.ts';
import { IconButton } from '@/components/IconButton.tsx';
import { NotFoundPage } from '@/components/NotFoundPage.tsx';
import { Page } from '@/components/Page.tsx';
import { PageHeader } from '@/components/PageHeader.tsx';
import { fullName } from '@/domain/countries.ts';
import { coinPath, type CoinLinkState } from '@/routing/paths.ts';
import { CoinDetails } from './CoinDetails.tsx';
import styles from './CoinPage.module.css';
import { SwipeView } from './SwipeView.tsx';
import { useNeighbours } from './useNeighbours.ts';
import { usePreloadedPictures } from './usePreloadedPictures.ts';

export function CoinPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation() as { state: CoinLinkState | null };
  const neighbours = useNeighbours(id, state?.trail);
  // Pri preverjanju kovanca listanja ni: odločaš se o tem, ki ga držiš v roki.
  const { previous, next } = state?.checked ? {} : neighbours;
  usePreloadedPictures(previous, next);
  const coin = findCoin(id);
  if (!coin) return <NotFoundPage />;

  const open = (target: string | undefined) => {
    if (!target) return;
    void navigate(coinPath(target), { replace: true, state: { trail: state?.trail } });
  };

  return (
    <SwipeView
      contentKey={id}
      onPrevious={previous ? () => open(previous.id) : undefined}
      onNext={next ? () => open(next.id) : undefined}
      disabled={state?.checked !== undefined}
    >
      {({ goPrevious, goNext, contentRef }) => (
        <Page title={fullName(coin)} className={styles.page}>
          <PageHeader>
            {!state?.checked && (
              <>
                <IconButton
                  icon="left"
                  label="Prejšnji kovanec"
                  disabled={!previous}
                  onClick={goPrevious}
                />
                <IconButton
                  icon="right"
                  label="Naslednji kovanec"
                  disabled={!next}
                  onClick={goNext}
                />
              </>
            )}
          </PageHeader>
          <div ref={contentRef}>
            <CoinDetails key={id} coin={coin} checked={state?.checked} trail={state?.trail} />
          </div>
        </Page>
      )}
    </SwipeView>
  );
}
