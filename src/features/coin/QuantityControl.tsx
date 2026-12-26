import { useLayoutEffect, useRef } from 'react';
import { coins, groupOf, type Coin } from '@shared/catalog.ts';
import { Button } from '@/components/Button.tsx';
import { useConfirm } from '@/components/confirm.ts';
import { Icon } from '@/components/Icon.tsx';
import { IconButton } from '@/components/IconButton.tsx';
import { useToast } from '@/components/toast.ts';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { isOffline, messageOf } from '@/lib/api.ts';
import styles from './QuantityControl.module.css';

interface Props {
  coin: Coin;
  /** added: kovanec je pravkar prvič prišel v zbirko. */
  onChange: (added: boolean) => void;
  onSaved: () => void;
  onRejected: () => void;
}

/** Dodajanje v zbirko in število kosov. */
export function QuantityControl({ coin, onChange, onSaved, onRejected }: Props) {
  const toast = useToast();
  const confirm = useConfirm();
  const { itemOf, owns, isListed, ownPhotoOf, changeQuantity } = useCollection();
  const quantity = itemOf(coin)?.qty ?? 0;
  const isOwned = quantity > 0;

  // Pritisnjeni gumb zamenja drug; fokus ostane tu in ne pade na začetek strani.
  const ref = useRef<HTMLDivElement>(null);
  const wasOwned = useRef(isOwned);
  useLayoutEffect(() => {
    if (wasOwned.current === isOwned) return;
    wasOwned.current = isOwned;
    if (document.activeElement === document.body) ref.current?.focus({ preventScroll: true });
  }, [isOwned]);

  const addedMessage = () => {
    if (quantity > 0) return 'Dodano v zbirko.';
    const group = groupOf(coin);
    const ownsAfter = (other: Coin) => other === coin || owns(other);
    const isComplete = group && coins.filter((other) => groupOf(other) === group).every(ownsAfter);
    if (isComplete) return `Podskupina je polna: ${group.title}!`;
    return `Dodano. V zbirki imaš ${coins.filter(ownsAfter).length} od ${coins.filter(isListed).length}.`;
  };

  // Sprememba je vidna takoj; če je strežnik ne sprejme, se razveljavi.
  const change = async (delta: 1 | -1, message: string) => {
    onChange(delta > 0 && quantity === 0);
    toast(message);
    try {
      await changeQuantity(coin, delta);
      onSaved();
    } catch (error) {
      onRejected();
      toast(isOffline(error) ? 'Brez interneta zbirke ni mogoče spremeniti.' : messageOf(error));
    }
  };

  const add = () => {
    if (quantity === 0 && 'vibrate' in navigator) navigator.vibrate(12);
    return change(1, addedMessage());
  };
  const remove = async () => {
    const isLast = quantity === 1;
    const confirmed =
      !isLast ||
      (await confirm({
        title: 'Odstranim kovanec iz zbirke?',
        description: ownPhotoOf(coin) && 'Odstranjena bo tudi tvoja slika.',
        action: 'Odstrani',
      }));
    if (confirmed) await change(-1, 'Odstranjeno iz zbirke.');
  };

  return (
    <div ref={ref} tabIndex={-1} role="group" aria-label="Kovanec v zbirki" className={styles.root}>
      {isOwned ? (
        <div className={styles.control} data-testid="quantity">
          <span className={styles.status}>
            <Icon name="check" className={styles.check} />V zbirki
          </span>
          <IconButton
            icon="minus"
            label="Odstrani kos"
            className={styles.step}
            onClick={() => void remove()}
          />
          <output className={styles.quantity} aria-label="Število kosov">
            {quantity}
          </output>
          <IconButton
            icon="plus"
            label="Dodaj kos"
            className={styles.step}
            onClick={() => void add()}
          />
        </div>
      ) : (
        <Button variant="go" onClick={() => void add()}>
          Dodaj v zbirko
        </Button>
      )}
    </div>
  );
}
