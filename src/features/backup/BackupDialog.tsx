import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/Button.tsx';
import { useConfirm } from '@/components/confirm.ts';
import { Dialog } from '@/components/Dialog.tsx';
import { Meter } from '@/components/Meter.tsx';
import { OptionButton } from '@/components/OptionButton.tsx';
import { useToast } from '@/components/toast.ts';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { useSession } from '@/features/session/sessionContext.ts';
import { isOffline, messageOf } from '@/lib/api.ts';
import styles from './BackupDialog.module.css';
import { coinsToExport, createBackup } from './createBackup.ts';
import { readBackup, type Backup } from './readBackup.ts';
import { itemsToImport, restoreBackup } from './restoreBackup.ts';
import { saveFile } from './saveFile.ts';

interface Work {
  title: string;
  done: number;
  total: number;
}

function describeBackup(coinCount: number, { photos, unknown }: Backup) {
  const parts = [`Kovancev: ${coinCount}`, `slik: ${photos.size}`];
  if (unknown) parts.push(`neznanih: ${unknown}`);
  return `${parts.join(', ')}. Drugi kovanci v tvoji zbirki ostanejo.`;
}

/** Izvoz zbirke v eno datoteko ZIP in uvoz iste datoteke. */
export default function BackupDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const confirm = useConfirm();
  const session = useSession();
  const collection = useCollection();
  const [work, setWork] = useState<Work | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  /** Obe funkciji vrneta sporočilo za konec. */
  const exportAll = async () => {
    if (!coinsToExport(collection).length) return 'Zbirka je še prazna.';
    try {
      const archive = await createBackup(collection, session.key, (done, total) =>
        setWork({ title: 'Pripravljam datoteko', done, total }),
      );
      saveFile(archive, `kovanci-${new Date().toLocaleDateString('sv')}.zip`);
      return 'Datoteka je pripravljena.';
    } catch (error) {
      if (isOffline(error)) return 'Za izvoz potrebuješ internet.';
      return `Izvoz ni uspel. ${messageOf(error)}`;
    }
  };

  const importFiles = async (files: File[]) => {
    try {
      const backup = await readBackup(files);
      const items = itemsToImport(backup, collection);
      if (!items.length && !backup.photos.size) return 'V datoteki ni kovancev.';
      const confirmed = await confirm({
        title: 'Uvozim zbirko?',
        description: describeBackup(items.length, backup),
        action: 'Uvozi',
      });
      if (!confirmed) return null;
      const withoutPhoto = await restoreBackup(collection, items, backup.photos, (done, total) =>
        setWork({ title: 'Uvažam', done, total }),
      );
      if (withoutPhoto.length) return `Uvoženo, brez slik: ${withoutPhoto.join(', ')}.`;
      return 'Zbirka je uvožena.';
    } catch (error) {
      if (isOffline(error)) return 'Povezava je prekinjena. Uvozi isto datoteko še enkrat.';
      return messageOf(error);
    }
  };

  const run = async (job: Promise<string | null>) => {
    const message = await job;
    onClose();
    if (message) toast(message);
  };
  const onFilesChosen = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const files = [...(target.files ?? [])];
    target.value = ''; // isto datoteko lahko izbereš še enkrat
    if (files.length) void run(importFiles(files));
  };

  if (work) {
    return (
      <Dialog label={work.title}>
        <h2>{work.title}</h2>
        <Meter value={work.done} max={work.total} className={styles.meter} />
        <p role="status" className={styles.progress}>
          {work.done} od {work.total}
        </p>
      </Dialog>
    );
  }
  return (
    <Dialog label="Izvoz in uvoz" onClose={onClose}>
      <OptionButton
        icon="download"
        title="Izvozi"
        description="Tabela in vse slike v eni datoteki ZIP"
        onClick={() => void run(exportAll())}
      />
      <OptionButton
        icon="upload"
        title="Uvozi"
        description="Izberi izvoženo datoteko"
        onClick={() => fileRef.current?.click()}
      />
      <Button variant="quiet" onClick={onClose}>
        Prekliči
      </Button>
      <input
        ref={fileRef}
        type="file"
        multiple
        hidden
        accept=".zip,.csv,image/*"
        aria-label="Datoteka z zbirko"
        onChange={onFilesChosen}
      />
    </Dialog>
  );
}
