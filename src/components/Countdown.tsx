'use client';
import { useEffect, useState } from 'react';

const IST = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });

/** Counts down to the booking cutoff (stored as UTC, shown in IST and the donor's own time). */
export function Countdown({ cutoffIso }: { cutoffIso: string }) {
  const end = Date.parse(cutoffIso);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = now === null ? null : end - now;
  if (left !== null && left <= 0) return <p className="font-semibold text-red-800">Booking for this cutoff has closed.</p>;
  const s = left === null ? 0 : Math.floor(left / 1000);
  const parts = [['days', Math.floor(s / 86400)], ['hrs', Math.floor((s % 86400) / 3600)], ['min', Math.floor((s % 3600) / 60)], ['sec', s % 60]] as const;
  return (
    <div>
      <p className="text-sm font-medium text-slate-warm">Booking closes</p>
      <div className="num mt-2 flex gap-4" role="timer" aria-label="Time until booking closes">
        {parts.map(([k, v]) => (
          <div key={k} className="min-w-14 text-center"><div className="font-display text-4xl font-semibold text-gold-deep">{left === null ? '–' : String(v).padStart(2, '0')}</div><div className="text-xs text-slate-warm">{k}</div></div>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-warm">{IST.format(end)} IST <span className="text-slate-warm/70">· your time: <span suppressHydrationWarning>{new Date(end).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span></span></p>
    </div>
  );
}
