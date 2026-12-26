import { useState } from 'react';
import { Button } from '@/components/Button.tsx';
import { Disclosure } from '@/components/Disclosure.tsx';
import { Icon } from '@/components/Icon.tsx';
import { useToast } from '@/components/toast.ts';
import { PROMPT } from '@/domain/match.ts';
import { storage } from '@/lib/storage.ts';
import styles from './HowTo.module.css';

/** Kako pridobiš odgovor. Razprto je, dokler navodila še nisi kopiral. */
export function HowTo() {
  const toast = useToast();
  const [isNew] = useState(() => !storage.get('navodilo'));
  const [showPrompt, setShowPrompt] = useState(false);

  const copyPrompt = async () => {
    storage.set('navodilo', 1);
    try {
      await navigator.clipboard.writeText(PROMPT);
      toast('Kopirano. Prilepi v nov pogovor s Claudom.');
    } catch {
      setShowPrompt(true);
      toast('Pridrži besedilo in ga kopiraj.');
    }
  };

  return (
    <div className={styles.card}>
      <Disclosure title="Kako dobim odgovor?" defaultOpen={isNew}>
        <ol className={styles.steps}>
          <li className={styles.step}>
            <b>Pripravi pogovor</b>
            <p>Kopiraj navodilo in ga pošlji Claudu v nov pogovor. To narediš samo enkrat.</p>
            <Button variant="quiet" className={styles.copy} onClick={() => void copyPrompt()}>
              <Icon name="copy" />
              Kopiraj navodilo
            </Button>
            {showPrompt && <pre className={styles.prompt}>{PROMPT}</pre>}
          </li>
          <li className={styles.step}>
            <b>Pošlji sliko kovanca</b>
            <p>Vedno v isti pogovor, brez besedila.</p>
          </li>
          <li className={styles.step}>
            <b>Kopiraj Claudov odgovor</b>
            <p>Vrni se sem in tapni »Prilepi Claudov odgovor«.</p>
          </li>
        </ol>
      </Disclosure>
    </div>
  );
}
