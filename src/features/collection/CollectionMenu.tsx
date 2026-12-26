import { lazy, Suspense, useState } from 'react';
import { useConfirm } from '@/components/confirm.ts';
import { IconButton } from '@/components/IconButton.tsx';
import { useSession } from '@/features/session/sessionContext.ts';
import styles from './CollectionMenu.module.css';

const BackupDialog = lazy(() => import('@/features/backup/BackupDialog.tsx'));

/** Redka dejanja v zgornjem desnem kotu. */
export function CollectionMenu() {
  const session = useSession();
  const confirm = useConfirm();
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  const changeKey = async () => {
    const confirmed = await confirm({
      title: 'Zamenjam ključ?',
      description: 'Zbirka ostane shranjena pod sedanjim ključem.',
      action: 'Zamenjaj',
    });
    if (confirmed) session.close();
  };

  return (
    <div className={styles.menu}>
      <IconButton
        icon="exchange"
        label="Izvoz in uvoz"
        showLabel
        onClick={() => setIsBackupOpen(true)}
      />
      <IconButton icon="key" label="Zamenjaj ključ" showLabel onClick={() => void changeKey()} />
      {isBackupOpen && (
        <Suspense>
          <BackupDialog onClose={() => setIsBackupOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
