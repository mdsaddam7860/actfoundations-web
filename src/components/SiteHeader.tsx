import { getFundTags, safe } from '@/lib/api';
import { Header, type NavItem } from './Header';

// Used when the fund-tags API is offline or returns nothing, so the navbar is never empty.
const FALLBACK: NavItem[] = [
  { href: '/qurbani-in-india', label: 'Qurbani' },
  { href: '/ramadan-in-india', label: 'Ramadan' },
  { href: '/water-wells-india', label: 'Water' },
  { href: '/orphan-sponsorship-india', label: 'Orphans' },
];

const titleCase = (code: string) => code.toLowerCase().replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

/** Server component: fetches nav fund tags (cache tag `fund-tags`), sorts by sortOrder, links to navHref or /appeals?fundTag=CODE. */
export async function SiteHeader() {
  const tags = await safe(getFundTags(true));
  const links: NavItem[] = (tags ?? [])
    .filter((t) => t.showInNav !== false && t.code)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((t) => ({ href: t.navHref || `/appeals?fundTag=${encodeURIComponent(t.code)}`, label: t.label ?? t.name ?? titleCase(t.code) }));
  return <Header tagLinks={links.length ? links : FALLBACK} />;
}
