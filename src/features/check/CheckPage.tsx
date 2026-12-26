import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { coins, findCoin } from '@shared/catalog.ts';
import { Icon } from '@/components/Icon.tsx';
import { Page } from '@/components/Page.tsx';
import { PageHeader } from '@/components/PageHeader.tsx';
import { SearchField } from '@/components/SearchField.tsx';
import { isLabelledReply, matchReply, type MatchResult } from '@/domain/match.ts';
import { searchCoins } from '@/domain/search.ts';
import { useCollection } from '@/features/collection/collectionContext.ts';
import { storage } from '@/lib/storage.ts';
import { coinPath, type CoinLinkState } from '@/routing/paths.ts';
import { useHistoryState } from '@/routing/useHistoryState.ts';
import styles from './CheckPage.module.css';
import { HowTo } from './HowTo.tsx';
import { Message, type MessageKind } from './Message.tsx';
import { SearchResults } from './SearchResults.tsx';

const PASTE_SETTLES = 80;
const PLACEHOLDER = 'Ali poišči: država, leto, motiv';

/** Preveri, ali kovanec že imaš: prilepi Claudov odgovor ali ga poišči ročno. */
export function CheckPage() {
  const navigate = useNavigate();
  const { isListed } = useCollection();
  const [query, setQuery] = useHistoryState('query', '');
  const [candidates, setCandidates] = useHistoryState<string[] | null>('candidates', null);
  const [message, setMessage] = useState<MessageKind | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const settle = useRef<number>(undefined);

  const show = (result: MatchResult) => {
    setQuery('');
    setMessage(null);
    if (result.status !== 'match') {
      setCandidates(null);
      setMessage(result.status);
      return;
    }
    storage.set('navodilo', 1); // pogovor je že pripravljen
    if (result.confident) {
      const [best] = result.candidates;
      const state: CoinLinkState = { checked: { candidates: result.candidates } };
      void navigate(coinPath(best), { state });
    } else {
      setCandidates(result.candidates);
    }
  };
  const recognise = (reply: string) => show(matchReply(reply, coins));

  const onType = (text: string) => {
    setQuery(text);
    setCandidates(null);
    setMessage(null);
    clearTimeout(settle.current);
    // Nekatere tipkovnice prilepijo odgovor vrstico za vrstico, zato počakamo na celega.
    if (isLabelledReply(text))
      settle.current = window.setTimeout(() => recognise(text), PASTE_SETTLES);
  };

  const pasteFromClipboard = async () => {
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      fieldRef.current?.focus();
      setMessage('paste-manually');
      return;
    }
    if (text.trim()) recognise(text);
    else setMessage('empty-clipboard');
  };

  // Na računalniku zadošča Ctrl+V kjer koli na strani.
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    const text = event.clipboardData?.getData('text') ?? '';
    const intoField = event.target === fieldRef.current;
    if (!text.trim() || (intoField && !isLabelledReply(text))) return;
    event.preventDefault();
    recognise(text);
  });
  useEffect(() => {
    const listener = (event: ClipboardEvent) => onPaste(event);
    document.addEventListener('paste', listener);
    if (matchMedia('(hover: hover)').matches) fieldRef.current?.focus();
    return () => {
      document.removeEventListener('paste', listener);
      clearTimeout(settle.current);
    };
  }, []);

  const isSearching = query.trim() !== '' && !isLabelledReply(query);
  return (
    <Page title="Preveri" className={styles.page}>
      <PageHeader title="Preveri kovanec" />
      <button type="button" className={styles.paste} onClick={() => void pasteFromClipboard()}>
        <Icon name="paste" />
        Prilepi Claudov odgovor
      </button>
      <SearchField
        ref={fieldRef}
        label={PLACEHOLDER}
        placeholder={PLACEHOLDER}
        value={query}
        onChange={onType}
      />
      {message && <Message kind={message} />}
      {candidates && (
        <SearchResults
          title="Kateri je pravi?"
          coins={candidates.map(findCoin).filter((coin) => coin !== undefined)}
          candidates={candidates}
        />
      )}
      {isSearching && <SearchResults coins={searchCoins(query).filter(isListed)} />}
      {!message && !candidates && !isSearching && <HowTo />}
    </Page>
  );
}
