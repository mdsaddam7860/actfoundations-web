# Act Foundations: public donor storefront (v4)

Next.js 15 (App Router) + TypeScript + Tailwind, wired to the Express/Prisma API and Admin/CMS panel.

## Run
```
cp .env.example .env.local
npm install
npm run dev        # npm run build to verify
```
`NEXT_PUBLIC_API_URL` = API server root, e.g. `https://actapi-production.up.railway.app` (`/api/v1` is appended in code; a trailing `/api/v1` is tolerated).
On the API set `PUBLIC_WEB_URL` to this storefront's URL (the same value as `NEXT_PUBLIC_SITE_URL` here).

## Routes
`/` · `/appeals` (`?fundTag=CODE`) · `/qurbani-in-india` · `/aqiqah-in-india` · `/zakat-in-india` · `/ramadan-in-india` ·
`/water-wells-india` · `/orphan-sponsorship-india` · `/[slug]` (any published cause, else any CMS page) · `/fundraise/[slug]` ·
`/fundraise/new` · `/stories` · `/stories/[slug]` · `/guides` · `/guides/[slug]` · `/transparency` · `/track` · `/portal` ·
`/checkout` · `POST /api/revalidate` · `robots.txt` · `sitemap.xml`

## How the pieces connect
- **Navbar:** `GET /fund-tags?navOnly=true` (tag `fund-tags`), `showInNav` only, `sortOrder` ascending, href = `navHref || /appeals?fundTag=CODE`.
  Falls back to a static set when the API is offline. Zakat Calculator, Stories, Transparency, Track proof and Donor portal are always present.
- **Cards:** `CauseArchCard` = arched `heroImageUrl` (arch emblem when empty), `subtitle || description`, live "From" price from the lowest active tier's `pricesMinor[currency]`,
  sold-out / "Booking closed" / "N of M left" from `soldSlots`, `maxSlotCapacity`, `istCutoffAt`. Fund-tag filters are derived from live data (no hardcoded enum).
- **Cart safety:** on load the saved cart is reconciled with `GET /causes`: unpublished causes, retired tiers, closed cutoffs and sold-out slots are removed, prices refreshed, and the donor sees a notice. If the API is unreachable the cart is left alone.
- **Checkout:** `POST /donations/intent` (UUID Idempotency-Key) -> `STRIPE` (Elements) or `RAZORPAY` (Standard Checkout) -> `/track?ref=…` polls every 2s (~20s) while `PENDING`, then fires Pixel `Donate` with the same `metaEventId` sent in the intent. Ritual fields (`beneficiaryNamesForDua`, `preferredIndianState`, `specialInstructions`) are captured per line.
- **Resilience:** every read uses `AbortSignal.timeout(4000)` (writes/downloads 15s). Server pages use `safe()` and show a fallback instead of throwing; `app/error.tsx` catches anything else.
- **SEO:** `buildMetadata()` gives every route canonical + OpenGraph + Twitter. `BreadcrumbList` JSON-LD on inner pages; `Article` JSON-LD on stories and guides; `NGO` JSON-LD in the root layout. Sitemap includes causes, stories and guides. Robots disallow `/admin`, `/portal`, `/api`.
- **ISR:** `POST /api/revalidate` with `x-revalidate-secret` (= `REVALIDATION_SECRET`, alias `REVALIDATE_SECRET`). Body: `{ slug }`, `{ tags[] }`, `{ paths[] }`, or empty for everything.
  Tags: `causes`, `fund-tags`, `stories`, `guides`, `nisab`, `cms-page-<slug>`, `fundraiser:<slug>`.
- **Images:** `next/image` everywhere, inside aspect-ratio containers (no layout shift); the hero image is `priority`. Allowed hosts: Cloudinary, the API host, and `NEXT_PUBLIC_IMAGE_HOSTS`.

## Assumptions to confirm
- `GET /fund-tags` returns `[{ code, label|name, showInNav, sortOrder, navHref }]` (or `{ fundTags: [...] }`). Not in contract v1.
- `GET /cms/guides` returns story-shaped items (`slug,title,excerpt,body,coverImageUrl?,publishedAt?,updatedAt?,seoTitle?,seoDescription?`). Not in contract v1.
- Story and guide detail pages are found in the list response (stories: latest 30 per contract), so older stories 404.
- `fxRates[currency]` = INR per 1 unit; used only for an "≈ ₹" hint, hidden if a rate looks inverted.
- Track, fundraiser `donations[]` and annual statement shapes are inferred (see `src/lib/types.ts`).
- Nisab fallback constants, 100% Zakat copy and Dua rules copy need Shariah-board sign-off.
