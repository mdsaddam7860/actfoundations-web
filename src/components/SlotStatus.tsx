'use client';
import { useEffect, useState } from 'react';
import type { CauseDTO } from '@/lib/types';

export function causeState(c: Pick<CauseDTO, 'maxSlotCapacity' | 'soldSlots' | 'remainingSlots' | 'istCutoffAt' | 'isCutoffPassed'>, now: number | null) {
  const remaining = c.remainingSlots ?? (c.maxSlotCapacity != null ? Math.max(0, c.maxSlotCapacity - c.soldSlots) : null);
  const soldOut = remaining === 0;
  const closed = !!c.isCutoffPassed || (now !== null && !!c.istCutoffAt && now > Date.parse(c.istCutoffAt));
  return { remaining, soldOut, closed };
}

/** Live slot / cutoff badge. Time is read on the client so cached (ISR) pages never show a stale "open" state for long. */
export function SlotStatus({ cause }: { cause: Pick<CauseDTO, 'maxSlotCapacity' | 'soldSlots' | 'remainingSlots' | 'istCutoffAt' | 'isCutoffPassed'> }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); }, []);
  const { remaining, soldOut, closed } = causeState(cause, now);
  if (soldOut) return <span className="text-sm font-semibold text-red-800">Sold out</span>;
  if (closed) return <span className="text-sm font-semibold text-red-800">Booking closed</span>;
  if (remaining == null || cause.maxSlotCapacity == null) return null;
  const low = remaining <= Math.max(3, Math.ceil(cause.maxSlotCapacity * 0.1));
  return <span className={`num text-sm font-medium ${low ? 'text-gold-deep' : 'text-forest-700'}`}>{remaining} of {cause.maxSlotCapacity} left</span>;
}
