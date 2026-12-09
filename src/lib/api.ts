import type {
  CauseDTO, CmsPageDTO, Currency, DonationOrderDTO, FundTagDTO, FundraiserDetail, GuideDTO, ImpactStoryDTO, IntentPayload,
  IntentResponse, NisabConfig, TrackResult, TrackingConfig, TransparencySummary,
} from './types';

// NEXT_PUBLIC_API_URL is the server root. A trailing /api/v1 is tolerated and stripped.
const ROOT = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '').replace(/\/api\/v1$/, '');
const BASE = `${ROOT}/api/v1`;

/** Reads give up after 4s so a slow API degrades a page instead of hanging it. Writes and downloads get longer. */
const READ_TIMEOUT_MS = 4000;
const WRITE_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public fieldErrors: Record<string, string[]> = {}) {
    super(message);
  }
}

type Init = RequestInit & { next?: { revalidate?: number; tags?: string[] } };

async function http(path: string, init: Init, timeoutMs: number): Promise<Response> {
  try {
    return await fetch(`${BASE}${path}`, { ...init, signal: init.signal ?? AbortSignal.timeout(timeoutMs) });
  } catch {
    // Timeout, DNS failure, offline, CORS: all look the same to the donor.
    throw new ApiError(0, 'NETWORK', 'We could not reach the server. Please check your connection and try again.');
  }
}

async function request<T>(path: string, init: Init = {}): Promise<T> {
  const write = !!init.method && init.method !== 'GET';
  const res = await http(path, { ...init, headers: { 'Content-Type': 'application/json', ...init.headers } }, write ? WRITE_TIMEOUT_MS : READ_TIMEOUT_MS);
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const e = body?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Something went wrong. Please try again.', e?.details?.fieldErrors ?? {});
  }
  return body.data as T;
}

/** For server components: an API outage should degrade the page, not break it. */
export async function safe<T>(p: Promise<T>): Promise<T | null> {
  try { return await p; } catch { return null; }
}

const ISR = { revalidate: 300 };

// ---- Public catalogue & CMS (cache tags match POST /api/revalidate) ----
export function getCauses(opts: { fundTag?: string; fresh?: boolean } = {}) {
  const q = opts.fundTag ? `?fundTag=${encodeURIComponent(opts.fundTag)}` : '';
  return request<{ causes: CauseDTO[]; fxRates: Partial<Record<Currency, number>> }>(`/causes${q}`, opts.fresh ? { cache: 'no-store' } : { next: { ...ISR, tags: ['causes'] } });
}
export const getCause = (slug: string) => request<CauseDTO>(`/causes/${slug}`, { next: { revalidate: 60, tags: ['causes'] } });
export const getPage = (slug: string) => request<CmsPageDTO>(`/cms/pages/${slug}`, { next: { ...ISR, tags: [`cms-page-${slug}`] } });
export const getStories = () => request<ImpactStoryDTO[]>('/cms/stories', { next: { ...ISR, tags: ['stories'] } });
/** Assumed endpoint (not in contract v1): published guides, same shape family as stories. */
export const getGuides = () => request<GuideDTO[]>('/cms/guides', { next: { ...ISR, tags: ['guides'] } });
export const getNisab = () => request<NisabConfig>('/cms/config/nisab', { next: { revalidate: 3600, tags: ['nisab'] } });
export const getTrackingConfig = () => request<TrackingConfig>('/cms/config/tracking');
export const getTransparency = (fy: string) => request<TransparencySummary>(`/cms/transparency/summary?fy=${encodeURIComponent(fy)}`, { next: { revalidate: 600 } });
export const getFundraiser = (slug: string) => request<FundraiserDetail>(`/fundraisers/${slug}`, { next: { revalidate: 30, tags: [`fundraiser:${slug}`] } });

/** Navbar tags. Accepts either a bare array or { fundTags: [...] }. */
export async function getFundTags(navOnly = true): Promise<FundTagDTO[]> {
  const d = await request<FundTagDTO[] | { fundTags: FundTagDTO[] }>(`/fund-tags${navOnly ? '?navOnly=true' : ''}`, { next: { ...ISR, tags: ['fund-tags'] } });
  return Array.isArray(d) ? d : d?.fundTags ?? [];
}

/** Indian financial year (Apr-Mar), e.g. Dec 2026 -> "2026-2027". */
export function currentFiscalYear(d = new Date()) {
  const y = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return `${y}-${y + 1}`;
}

// ---- Checkout & tracking ----
/** 201 = created, 200 = idempotent replay (reused: true). 409 capacity / 422 cutoff or currency surface as ApiError. */
export async function createIntent(payload: IntentPayload, idempotencyKey: string): Promise<IntentResponse> {
  const res = await http('/donations/intent', {
    method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
  }, WRITE_TIMEOUT_MS);
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const e = body?.error;
    throw new ApiError(res.status, e?.code ?? 'UNKNOWN', e?.message ?? 'Something went wrong. Please try again.', e?.details?.fieldErrors ?? {});
  }
  return { ...body.data, reused: body.reused ?? body.data?.reused ?? res.status === 200 };
}
export const trackOrder = (ref: string) => request<TrackResult>(`/donations/track?ref=${encodeURIComponent(ref)}`, { cache: 'no-store' });

// ---- Donor portal ----
export type DonorSession = { accessToken: string; refreshToken: string; user: { email: string } };
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });
export const requestOtp = (email: string, phone?: string) =>
  request<{ message: string; expiresInSeconds: number }>('/auth/donor/otp/request', { method: 'POST', body: JSON.stringify(phone ? { email, phone } : { email }) });
export const verifyOtp = (email: string, code: string) =>
  request<DonorSession>('/auth/donor/otp/verify', { method: 'POST', body: JSON.stringify({ email, code }) });
export const donorDonations = (t: string) => request<DonationOrderDTO[]>('/donor/donations', { headers: auth(t), cache: 'no-store' });
export const donorSubscriptions = (t: string) => request<DonationOrderDTO[]>('/donor/subscriptions', { headers: auth(t), cache: 'no-store' });
export const resendReceipt = (t: string, ref: string) =>
  request<{ resent: boolean }>(`/donor/donations/${ref}/receipt/resend`, { method: 'POST', headers: auth(t) });
export const cancelSubscription = (t: string, subId: string) =>
  request<{ subscriptionId: string; status: string }>(`/donor/subscriptions/${subId}/cancel`, { method: 'POST', headers: auth(t) });
export const createFundraiser = (t: string, body: { causeId: string; title: string; inMemoryOf?: string; story: string; goalCurrency?: string; goalMinor: number }) =>
  request<FundraiserDetail>('/fundraisers', { method: 'POST', headers: auth(t), body: JSON.stringify(body) });

async function blobUrl(path: string, t: string, failMsg: string, notFoundMsg?: string) {
  const res = await http(path, { headers: auth(t) }, WRITE_TIMEOUT_MS);
  if (!res.ok) throw new ApiError(res.status, 'DOWNLOAD_FAILED', res.status === 404 && notFoundMsg ? notFoundMsg : failMsg);
  return URL.createObjectURL(await res.blob());
}
export const downloadReceipt = (t: string, ref: string) => blobUrl(`/donor/donations/${ref}/receipt`, t, 'Could not download the receipt.');
export const downloadStatement = (t: string, fy: string) =>
  blobUrl(`/donor/statements/annual?fy=${encodeURIComponent(fy)}`, t, 'Could not download the statement.', 'No donations found for that financial year.');
