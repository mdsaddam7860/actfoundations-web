'use client';
import { getConsent } from './consent';
import type { IntentPayload } from './types';

const KEY = 'act_attr';
const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'] as const;

/** Call on each page load: remembers first-touch campaign params for the session. */
export function captureAttribution() {
  try {
    const q = new URLSearchParams(location.search);
    const found: Record<string, string> = {};
    PARAMS.forEach((k) => { const v = q.get(k); if (v) found[k] = v; });
    if (Object.keys(found).length && !sessionStorage.getItem(KEY)) sessionStorage.setItem(KEY, JSON.stringify(found));
  } catch { /* ignore */ }
}

const cookie = (n: string) => document.cookie.split('; ').find((c) => c.startsWith(n + '='))?.split('=')[1];

export const generateMetaEventId = (prefix = 'act') =>
  `${prefix}_${Math.floor(Date.now() / 1000)}_${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;

export function buildAttribution(metaEventId: string): IntentPayload['attribution'] {
  const consent = getConsent() === 'granted';
  let s: Record<string, string> = {};
  try { s = JSON.parse(sessionStorage.getItem(KEY) ?? '{}'); } catch { /* ignore */ }
  const fbclid = s.fbclid;
  return {
    metaEventId,
    marketingConsent: consent,
    // UTMs are first-party campaign attribution; browser identifiers only travel with consent.
    utmSource: s.utm_source, utmMedium: s.utm_medium, utmCampaign: s.utm_campaign,
    utmContent: s.utm_content, utmTerm: s.utm_term,
    ...(consent && {
      fbp: cookie('_fbp'),
      fbc: cookie('_fbc') ?? (fbclid ? `fb.1.${Date.now()}.${fbclid}` : undefined),
      fbclid,
    }),
  };
}

/** Fires a browser Pixel event only when consent is granted and the pixel has loaded. */
export function track(event: string, params: Record<string, unknown>, eventID: string) {
  if (getConsent() !== 'granted' || typeof window.fbq !== 'function') return;
  window.fbq('track', event, params, { eventID });
}
