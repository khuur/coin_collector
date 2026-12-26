import { useActionState } from 'react';
import { MIN_KEY_LENGTH } from '@shared/collection.ts';
import { Button } from '@/components/Button.tsx';
import { useToast } from '@/components/toast.ts';
import { api, messageOf } from '@/lib/api.ts';
import { storage } from '@/lib/storage.ts';
import styles from './LoginPage.module.css';

const PICTURES = ['FR-2024-1', 'SI-2022-1', 'IT-2006-1'];

export function LoginPage({ onOpen }: { onOpen: (key: string) => void }) {
  const toast = useToast();
  const [typed, open, isOpening] = useActionState(async (_: string, form: FormData) => {
    const key = (form.get('key') as string).trim();
    if (key.length < MIN_KEY_LENGTH) {
      toast(`Ključ naj ima vsaj ${MIN_KEY_LENGTH} znakov.`);
      return key;
    }
    try {
      const { items, isNew } = await api.collection(key);
      storage.set('kljuc', key);
      storage.set('zbirka', items);
      if (isNew) toast('S tem ključem še ni zbirke, zato je prazna.');
      onOpen(key);
    } catch (error) {
      toast(messageOf(error));
    }
    return key;
  }, '');

  return (
    <main className={styles.page}>
      <title>Kovanci</title>
      <div className={styles.coins} aria-hidden="true">
        {PICTURES.map((id) => (
          <img key={id} alt="" className={styles.coin} src={`/official/big/${id}.webp`} />
        ))}
      </div>
      <h1 className={styles.title}>Kovanci</h1>
      <form action={open}>
        <label htmlFor="key" className={styles.label}>
          Tvoj ključ
        </label>
        <input
          key={typed} // React polje po oddaji izprazni, vpisani ključ pa naj ob napaki ostane
          id="key"
          name="key"
          type="password"
          autoComplete="current-password"
          className={styles.input}
          defaultValue={typed}
          minLength={MIN_KEY_LENGTH}
          required
        />
        <Button type="submit" className={styles.submit} disabled={isOpening}>
          {isOpening ? 'Odpiram …' : 'Odpri zbirko'}
        </Button>
      </form>
      <p className={styles.hint}>
        Prvič tu? Izmisli si ključ z vsaj {MIN_KEY_LENGTH} znaki. Z njim odpreš svojo zbirko na
        vsaki napravi.
      </p>
    </main>
  );
}
