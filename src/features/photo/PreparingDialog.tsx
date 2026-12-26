import { Button } from '@/components/Button.tsx';
import { Dialog } from '@/components/Dialog.tsx';
import styles from './PreparingDialog.module.css';

/** Čakanje na sliko. Pri hitrem telefonu se sploh ne pokaže. */
export function PreparingDialog({ onCancel }: { onCancel: () => void }) {
  return (
    <Dialog label="Pripravljam sliko" onClose={onCancel} className={styles.dialog}>
      <p role="status" className={styles.message}>
        <span className={styles.spinner} />
        Pripravljam sliko
      </p>
      <Button variant="quiet" onClick={onCancel}>
        Prekliči
      </Button>
    </Dialog>
  );
}
