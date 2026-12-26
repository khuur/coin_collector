import type { ReactNode } from 'react';
import type { MatchResult } from '@/domain/match.ts';
import styles from './Message.module.css';

export type MessageKind =
  Exclude<MatchResult['status'], 'match'> | 'paste-manually' | 'empty-clipboard';

const MESSAGES: Record<MessageKind, ReactNode> = {
  regular: (
    <>
      <b>Navaden kovanec.</b> Ni za zbirko.
    </>
  ),
  'common-side': (
    <>
      <b>To je skupna stran.</b> Slikaj drugo.
    </>
  ),
  none: (
    <>
      <b>Tega kovanca ne najdem.</b> Poišči ga zgoraj po državi, letu ali motivu.
    </>
  ),
  'paste-manually': (
    <>
      Pridrži prst v polju zgoraj in izberi <b>Prilepi</b>.
    </>
  ),
  'empty-clipboard': 'Najprej kopiraj Claudov odgovor.',
};

export function Message({ kind }: { kind: MessageKind }) {
  return (
    <p role="status" className={styles.message}>
      {MESSAGES[kind]}
    </p>
  );
}
