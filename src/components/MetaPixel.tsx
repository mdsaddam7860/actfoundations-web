'use client';
import { useEffect } from 'react';
import { getTrackingConfig } from '@/lib/api';
import { useConsent } from '@/lib/consent';

/** Loads fbevents.js only after the donor grants consent. Pixel ID comes from the CMS tracking config. */
export function MetaPixel() {
  const consent = useConsent();
  useEffect(() => {
    if (consent !== 'granted' || window.fbq) return;
    let cancelled = false;
    getTrackingConfig().then(({ metaPixelId }) => {
      if (cancelled || !metaPixelId || window.fbq) return;
      /* eslint-disable @typescript-eslint/no-explicit-any */
      const fbq: any = function (...args: unknown[]) { fbq.callMethod ? fbq.callMethod(...args) : fbq.queue.push(args); };
      window.fbq = fbq; window._fbq = fbq; fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
      const s = document.createElement('script');
      s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(s);
      fbq('init', metaPixelId);
      fbq('track', 'PageView');
    }).catch(() => { /* tracking must never break the page */ });
    return () => { cancelled = true; };
  }, [consent]);
  return null;
}
