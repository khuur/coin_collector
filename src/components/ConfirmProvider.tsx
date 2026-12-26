import { useState, type ReactNode } from 'react';
import { Button } from './Button.tsx';
import { ConfirmContext, type Question } from './confirm.ts';
import styles from './ConfirmProvider.module.css';
import { Dialog } from './Dialog.tsx';

interface Pending extends Question {
  answer: (confirmed: boolean) => void;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = (question: Question) =>
    new Promise<boolean>((resolve) => {
      setPending({
        ...question,
        answer(confirmed) {
          setPending(null);
          resolve(confirmed);
        },
      });
    });

  return (
    <ConfirmContext value={confirm}>
      {children}
      {pending && (
        <Dialog label={pending.title} onClose={() => pending.answer(false)}>
          <h2>{pending.title}</h2>
          {pending.description && <p className={styles.description}>{pending.description}</p>}
          <div className={styles.actions}>
            <Button onClick={() => pending.answer(true)}>{pending.action}</Button>
            <Button variant="quiet" onClick={() => pending.answer(false)}>
              Prekliči
            </Button>
          </div>
        </Dialog>
      )}
    </ConfirmContext>
  );
}
