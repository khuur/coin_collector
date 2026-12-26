import { createContext, use } from 'react';
import type { Location } from 'react-router';

export const PreviousLocation = createContext<Location | null>(null);

/** Stran, s katere si prišel. */
export const usePreviousLocation = () => use(PreviousLocation);
