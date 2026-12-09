'use client';
import { isValidPhoneNumber, parsePhoneNumberFromString } from 'libphonenumber-js';
import type { CartLine } from './cart';
import type { Currency, IntentPayload } from './types';

export interface DonorForm {
  email: string; firstName: string; lastName: string; country: string; nationality: string;
  address: string; pan: string; isAnonymous: boolean; wantsWhatsApp: boolean; phone: string;
}
export const emptyDonor: DonorForm = {
  email: '', firstName: '', lastName: '', country: '', nationality: '', address: '', pan: '',
  isAnonymous: false, wantsWhatsApp: true, phone: '',
};

export const COUNTRIES = ['IN','US','GB','AE','SA','MY','CA','AU','QA','KW','BH','OM','SG','DE','FR','NL','IE','IT','ES','SE','NO','CH','NZ','ZA','TR','ID','PK','BD'];
export const countryName = (cc: string) => new Intl.DisplayNames(['en'], { type: 'region' }).of(cc) ?? cc;

export type Errors = Record<string, string>;

export function validate(d: DonorForm, lines: CartLine[]): Errors {
  const e: Errors = {};
  if (!/^\S+@\S+\.\S+$/.test(d.email)) e['donor.email'] = 'Enter a valid email address for your receipt.';
  if (!d.firstName.trim()) e['donor.firstName'] = 'Enter your first name.';
  if (!d.lastName.trim()) e['donor.lastName'] = 'Enter your last name.';
  if (!d.country) e['donor.country'] = 'Select your country of residence.';
  if (!d.nationality) e['donor.nationality'] = 'Select your nationality.';
  if (d.address.trim().length < 8) e['donor.address'] = 'Enter your full postal address (required for compliance receipts).';
  if (d.wantsWhatsApp && !(d.phone.startsWith('+') && isValidPhoneNumber(d.phone)))
    e['donor.phone'] = 'Enter a valid number with country code, e.g. +44 7700 900123.';
  lines.forEach((l) => {
    if (l.requiresRitualData && l.duaNames.filter((n) => n.trim()).length === 0)
      e[`dua.${l.key}`] = 'Add at least one name for Dua.';
  });
  return e;
}

export function buildIntent(
  d: DonorForm, lines: CartLine[], currency: Currency, isRecurring: boolean,
  attribution: IntentPayload['attribution'], fundraiserSlug?: string | null,
): IntentPayload {
  return {
    currency, isRecurring, isAnonymous: d.isAnonymous, ...(fundraiserSlug && { fundraiserSlug }),
    donor: {
      email: d.email.trim(), firstName: d.firstName.trim(), lastName: d.lastName.trim(),
      nationality: d.nationality, country: d.country, address: d.address.trim(),
      // Phone is only sent when the donor opts in to WhatsApp proof (backend sends WhatsApp when phone is present).
      phone: d.wantsWhatsApp ? parsePhoneNumberFromString(d.phone)?.number : undefined,
      pan: d.country === 'IN' && d.pan.trim() ? d.pan.trim().toUpperCase() : undefined,
    },
    attribution,
    items: lines.map((l) => ({
      causeId: l.causeId,
      ...(l.customUnitMinor !== undefined ? { quantity: 1, customUnitMinor: l.customUnitMinor } : { tierId: l.tierId, quantity: l.quantity }),
      ...(l.requiresRitualData && {
        ritual: {
          beneficiaryNamesForDua: l.duaNames.map((n) => n.trim()).filter(Boolean),
          animalOrShareOption: l.animalOrShareOption, preferredIndianState: l.preferredIndianState,
          specialInstructions: l.specialInstructions?.trim() || undefined,
        },
      }),
    })),
  };
}

/** Same payload => same Idempotency-Key (safe retries); changed payload => fresh key. */
export function idempotencyKeyFor(payload: IntentPayload): string {
  const body = JSON.stringify(payload);
  try {
    const s = JSON.parse(sessionStorage.getItem('act_idem') ?? 'null');
    if (s?.body === body) return s.key;
    const key = crypto.randomUUID();
    sessionStorage.setItem('act_idem', JSON.stringify({ body, key }));
    return key;
  } catch { return crypto.randomUUID(); }
}
