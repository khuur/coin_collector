import { Link } from 'react-router';
import { Notice } from '@/components/Notice.tsx';
import { Page } from '@/components/Page.tsx';
import { PageHeader } from '@/components/PageHeader.tsx';
import { HOME } from '@/routing/paths.ts';

export function NotFoundPage() {
  return (
    <Page title="Strani ni">
      <PageHeader />
      <Notice>
        <h1>Te strani ni</h1>
        <Link to={HOME}>Odpri mojo zbirko</Link>
      </Notice>
    </Page>
  );
}
