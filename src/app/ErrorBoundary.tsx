import { Component, type ReactNode } from 'react';
import { Button } from '@/components/Button.tsx';
import { Notice } from '@/components/Notice.tsx';

/** Ob nepričakovani napaki ponudi osvežitev namesto praznega zaslona. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Notice>
        <h1>Nekaj je šlo narobe</h1>
        <p>Tvoja zbirka je varna. Osveži stran in poskusi znova.</p>
        <div>
          <Button onClick={() => location.reload()}>Osveži</Button>
        </div>
      </Notice>
    );
  }
}
