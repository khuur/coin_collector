import { createContext, use } from 'react';

export type ShowToast = (message: string) => void;
export const ToastContext = createContext<ShowToast>(() => undefined);

/** Kratko obvestilo na dnu zaslona. */
export const useToast = () => use(ToastContext);
