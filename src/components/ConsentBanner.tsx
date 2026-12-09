'use client';
import { setConsent, useConsent } from '@/lib/consent';

export function ConsentBanner() {
  const consent = useConsent();
  if (consent) return null;
  return (
    <div role="region" aria-label="Cookie preferences" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl border border-forest/15 bg-white p-5 shadow-xl">
      <p className="text-sm text-ink-2">
        We use essential storage to run checkout. With your permission we also use Meta advertising cookies to measure which campaigns bring donors to us. Your donation works the same either way.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="btn-primary" onClick={() => setConsent('granted')}>Allow measurement</button>
        <button className="btn-quiet" onClick={() => setConsent('denied')}>Essential only</button>
      </div>
    </div>
  );
}
