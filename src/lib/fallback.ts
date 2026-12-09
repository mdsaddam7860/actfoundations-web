import type { CmsBlock } from './types';

/** Used only when the CMS page "home" is unreachable. No impact figures are invented here. */
export const FALLBACK_HOME: CmsBlock[] = [
  { id: 'f-hero', type: 'HERO', order: 1, isActive: true, props: {
    headline: 'Your giving reaches families in India, and you can follow it there.',
    subheadline: 'Give Zakat, Sadaqah and Qurbani through our teams on the ground. Every gift is named in Dua and documented with photo or video proof.',
    primaryCta: { label: 'Donate Now', href: '/#give' }, secondaryCta: { label: 'Calculate your Zakat', href: '/zakat-in-india' },
  } },
  { id: 'f-grid', type: 'CAUSE_GRID', order: 2, isActive: true, props: { heading: 'Where you can give', limit: 6 } },
  { id: 'f-faq', type: 'FAQ', order: 3, isActive: true, props: { heading: 'Questions donors ask', items: [
    { q: 'How will I know my donation was delivered?', a: 'After distribution you receive photos or videos by email, and on WhatsApp if you opt in at checkout. You can also look up any order with your reference on the Track page.' },
    { q: 'Are my names really read in Dua?', a: 'Yes. The names you enter at checkout are passed to our coordinator in India for the sacrifice or distribution.' },
  ] } },
];
