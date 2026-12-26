import { createContext, use } from 'react';

export interface Question {
  title: string;
  description?: string;
  /** Napis na gumbu, ki potrdi. */
  action: string;
}
export type Confirm = (question: Question) => Promise<boolean>;
export const ConfirmContext = createContext<Confirm>(() => Promise.resolve(false));

/** Vprašanje pred dejanjem, ki ga ni mogoče razveljaviti. */
export const useConfirm = () => use(ConfirmContext);
