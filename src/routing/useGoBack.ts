import { useNavigate } from 'react-router';
import { canGoBack } from './browserHistory.ts';
import { HOME } from './paths.ts';

/** Nazaj; če je stran odprta neposredno s povezavo, na začetek. */
export function useGoBack() {
  const navigate = useNavigate();
  return () => {
    if (canGoBack()) void navigate(-1);
    else void navigate(HOME, { replace: true });
  };
}
