'use client';
import { useSyncExternalStore } from 'react';

export type Consent = 'granted' | 'denied' | null;
const KEY = 'act_consent';
const EVT = 'act-consent';

export const getConsent = (): Consent => {
  try { return (localStorage.getItem(KEY) as Consent) ?? null; } catch { return null; }
};
export function setConsent(v: 'granted' | 'denied') {
  try { localStorage.setItem(KEY, v); } catch { /* storage blocked: treated as no consent */ }
  window.dispatchEvent(new Event(EVT));
}
const subscribe = (cb: () => void) => { window.addEventListener(EVT, cb); return () => window.removeEventListener(EVT, cb); };
export const useConsent = (): Consent => useSyncExternalStore(subscribe, getConsent, () => null);
