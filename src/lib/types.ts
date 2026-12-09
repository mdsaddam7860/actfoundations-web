// Mirrors act_foundations_api_contract.md v1.0.0 (public-facing subset).
export type Currency = 'USD' | 'GBP' | 'EUR' | 'AED' | 'SAR' | 'MYR' | 'INR';
export const CURRENCIES: Currency[] = ['USD', 'GBP', 'EUR', 'AED', 'SAR', 'MYR', 'INR'];
/** Fund tags are managed in the Admin panel, so this is an open string, not an enum (e.g. 'ZAKAT', 'QURBANI', or any code added later). */
export type FundTag = string;
export type PaymentGateway = 'STRIPE' | 'RAZORPAY' | 'MANUAL_WIRE';

export interface CauseTierDTO {
  id: string; causeId: string; label: string; description: string | null; slotsCost: number;
  pricesMinor: Partial<Record<Currency, number>>; sortOrder: number; isActive: boolean;
}
export interface CauseDTO {
  id: string; slug: string; title: string; subtitle: string | null; description: string;
  category: string; fundTag: FundTag; isRecurringEligible: boolean; requiresRitualData: boolean;
  fcraPurposeCode: string; targetIndianState: string; is80gEligible: boolean;
  maxSlotCapacity: number | null; soldSlots: number; remainingSlots?: number | null;
  istCutoffAt: string | null; isCutoffPassed?: boolean; hijriLabel: string | null; gregorianLabel: string | null;
  heroImageUrl: string | null; seoTitle: string | null; seoDescription: string | null; tiers: CauseTierDTO[];
}
export interface CmsBlock {
  id: string;
  type: 'HERO' | 'RICH_TEXT' | 'IMPACT_STATS' | 'CAUSE_GRID' | 'FAQ' | 'COMPLIANCE_DOCS' | 'CTA_BANNER';
  order: number; isActive: boolean; props: Record<string, unknown>;
}
export interface CmsPageDTO {
  id: string; slug: string; title: string; blocks: CmsBlock[]; seoTitle: string | null; seoDescription: string | null;
}
export interface ImpactStoryDTO {
  id: string; slug: string; title: string; excerpt: string; body: string; indianState: string;
  coverImageUrl: string; publishedAt: string | null;
}
export interface TrackingConfig { metaPixelId: string | null; metaGraphApiVersion: string; supportedCurrencies: Currency[] }

export interface IntentItem {
  causeId: string; tierId?: string; quantity: number; customUnitMinor?: number;
  ritual?: { beneficiaryNamesForDua: string[]; animalOrShareOption?: string; preferredIndianState?: string; specialInstructions?: string };
}
export interface IntentPayload {
  currency: Currency; isRecurring: boolean; isAnonymous: boolean; fundraiserSlug?: string;
  donor: { email: string; phone?: string; firstName: string; lastName: string; nationality: string; country: string; address: string; pan?: string };
  attribution: {
    metaEventId: string; fbp?: string; fbc?: string; fbclid?: string; utmSource?: string; utmMedium?: string;
    utmCampaign?: string; utmContent?: string; utmTerm?: string; marketingConsent: boolean;
  };
  items: IntentItem[];
}
export interface IntentResponse {
  orderId: string; publicRef: string; gateway: PaymentGateway; gatewayOrderId: string;
  clientSecret?: string; currency: Currency; totalMinor: number; metaEventId: string; reused?: boolean;
}

// ---- Added in v2 ----
export interface RitualFulfillmentDTO {
  id: string; lineItemId: string; beneficiaryNamesForDua: string[]; assignedDistrict: string | null;
  status: 'QUEUED' | 'SCHEDULED' | 'EXECUTED' | 'PROOF_SENT'; scheduledFor: string | null;
  executedAt: string | null; proofSentAt: string | null; proofMediaUrls: string[];
}
export interface DonationLineItemDTO {
  id: string; causeId: string; fundTag: FundTag; quantity: number; unitAmountMinor: number;
  totalAmountMinor: number; fulfillment?: RitualFulfillmentDTO | null;
}
export interface DonationOrderDTO {
  id: string; publicRef: string; currency: Currency; totalMinor: number; isRecurring: boolean;
  gatewaySubId: string | null; paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | 'DISPUTED';
  paidAt: string | null; createdAt: string; lineItems: DonationLineItemDTO[];
  complianceRecord?: { receiptSerialNumber: string | null } | null;
  inrEquivalentMinor?: number;
}
/** Contract says only "public order status + per-item timeline"; shape below is an assumption. */
export interface TrackResult {
  publicRef: string; paymentStatus: DonationOrderDTO['paymentStatus']; createdAt?: string;
  items?: { title?: string; label?: string; fulfillment?: RitualFulfillmentDTO | null }[];
  lineItems?: { title?: string; fulfillment?: RitualFulfillmentDTO | null }[];
}
export interface FundraiserDetail {
  id: string; slug: string; title: string; inMemoryOf: string | null; story: string;
  goalCurrency: Currency; goalMinor: number; raisedMinor: number; isActive: boolean;
  cause?: CauseDTO; creator?: { firstName?: string; lastName?: string };
  /** Shape of recent donations is not specified in the contract; assumed. */
  donations?: { donorName?: string | null; amountMinor: number; currency: Currency; createdAt: string }[];
}
export interface TransparencySummary {
  fiscalYear: string; fcraAdminExpenseRatioPct: number; fcraAdminCapPct: number; isWithinFcraCap: boolean;
  directExecutionOnly: boolean; totalDonationsInrMinor: number; totalDonationsCount: number;
}

/** Nisab values are in MAJOR decimal units (e.g. 61234.56), unlike every *Minor field. */
export interface NisabConfig {
  updatedAt: string; goldGrams: number; silverGrams: number; recommendedDefault: 'silver' | 'gold';
  byCurrency: Partial<Record<Currency, { goldNisabMajor: number; silverNisabMajor: number }>>;
}

// ---- Added in v4 ----
export interface FundTagDTO { code: string; label?: string; name?: string; showInNav?: boolean; sortOrder?: number; navHref?: string | null }
/** Guides share the story shape; coverImageUrl and indianState are optional. */
export interface GuideDTO {
  id?: string; slug: string; title: string; excerpt: string; body: string;
  coverImageUrl?: string | null; publishedAt?: string | null; updatedAt?: string | null;
  seoTitle?: string | null; seoDescription?: string | null;
}
