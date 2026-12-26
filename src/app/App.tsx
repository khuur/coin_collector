import { ConfirmProvider } from '@/components/ConfirmProvider.tsx';
import { ToastProvider } from '@/components/ToastProvider.tsx';
import { CollectionProvider } from '@/features/collection/CollectionProvider.tsx';
import { SessionProvider } from '@/features/session/SessionProvider.tsx';
import { AppRouter } from '@/routing/AppRouter.tsx';
import { AppRoutes } from './AppRoutes.tsx';
import { ErrorBoundary } from './ErrorBoundary.tsx';

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <ConfirmProvider>
          <SessionProvider>
            <CollectionProvider>
              <AppRouter>
                <AppRoutes />
              </AppRouter>
            </CollectionProvider>
          </SessionProvider>
        </ConfirmProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
