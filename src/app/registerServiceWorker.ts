import { isSaving } from '@/lib/api.ts';
import { pageKey } from '@/routing/browserHistory.ts';
import { rememberScroll } from '@/routing/scrollMemory.ts';

const CHECK_EVERY = 60_000;
const RETRY_AFTER = 1000;
const LAST_REPAIR = 'popravilo';

/** Osvežitev bi prekinila shranjevanje, odprto okno ali vpisovanje. */
function isBusy() {
  const field = document.activeElement;
  const isTyping =
    field instanceof HTMLTextAreaElement ||
    (field instanceof HTMLInputElement && !['radio', 'range'].includes(field.type));
  return (
    isSaving() ||
    document.querySelector('dialog[open]') !== null ||
    (isTyping && field.value !== '')
  );
}

function reload() {
  const key = pageKey();
  if (key) rememberScroll(key);
  location.reload();
}

function reloadWhenIdle() {
  if (isBusy()) setTimeout(reloadWhenIdle, RETRY_AFTER);
  else reload();
}

/** Del aplikacije, ki ga po objavi nove različice ni več, dobi osvežena stran. Največ enkrat na minuto. */
function repairMissingChunk() {
  try {
    const last = Number(sessionStorage.getItem(LAST_REPAIR));
    if (!navigator.onLine || Date.now() - last < CHECK_EVERY) return;
    sessionStorage.setItem(LAST_REPAIR, String(Date.now()));
  } catch {
    return; // brez zapisa ne vemo, ali se osvežitev ponavlja
  }
  reloadWhenIdle();
}

/** Delovanje brez interneta. Ko je nova različica naložena, se stran osveži sama, ko ničesar ne prekine. */
export function registerServiceWorker() {
  addEventListener('vite:preloadError', repairMissingChunk);
  if (!('serviceWorker' in navigator)) return;
  const isUpdate = navigator.serviceWorker.controller !== null;
  const registration = navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  let checked = Date.now();

  if (isUpdate) {
    navigator.serviceWorker.addEventListener('controllerchange', reloadWhenIdle, { once: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - checked < CHECK_EVERY) return;
    checked = Date.now();
    void registration.then((worker) => worker?.update()).catch(() => undefined);
  });
}
