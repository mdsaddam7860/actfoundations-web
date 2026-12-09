import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

const ok = (a: string, b: string) => { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const strs = (v: unknown): string[] => (Array.isArray(v) ? v : [v]).filter((s): s is string => typeof s === 'string' && s.length > 0);

/**
 * On-demand ISR for the backend / Admin panel. POST with header `x-revalidate-secret` (= REVALIDATION_SECRET; REVALIDATE_SECRET is an alias).
 * Body (all optional): { path, paths[], tag, tags[], slug }.
 * Tags in use: `causes`, `fund-tags`, `stories`, `guides`, `nisab`, `cms-page-<slug>`, `fundraiser:<slug>`.
 * `slug` refreshes `cms-page-<slug>` and its route ("home" -> "/"). An empty body refreshes the whole site.
 */
export async function POST(req: Request) {
  const secret = process.env.REVALIDATION_SECRET ?? process.env.REVALIDATE_SECRET;
  const given = req.headers.get('x-revalidate-secret') ?? '';
  if (!secret || !ok(given, secret)) {
    return NextResponse.json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid revalidation secret' } }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const slug = typeof body.slug === 'string' ? body.slug : null;
  const tags = [...strs(body.tag), ...strs(body.tags), ...(slug ? [`cms-page-${slug}`] : [])];
  const paths = [...strs(body.path), ...strs(body.paths), ...(slug ? [slug === 'home' ? '/' : `/${slug}`] : [])];
  if (!tags.length && !paths.length) { revalidatePath('/', 'layout'); return NextResponse.json({ revalidated: true, path: '/' }); }
  tags.forEach((t) => revalidateTag(t));
  paths.forEach((p) => revalidatePath(p));
  return NextResponse.json({ revalidated: true, path: paths[0] ?? null, tags });
}
