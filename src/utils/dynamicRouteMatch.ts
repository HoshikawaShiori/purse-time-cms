import { normalizeSlug } from './catalogQuery';

const PARAM_SEG_RE = /^:([a-zA-Z0-9_]+)$/;

/** Returns true when a CMS page slug contains a dynamic route segment such as `/testpage/:slug`. */
export function isDynamicSlugPattern(slug?: string | null): boolean {
  if (!slug) return false;
  return normalizeSlug(slug)
    .split('/')
    .some((seg) => PARAM_SEG_RE.test(seg));
}

/** Extracts the first `:param` name from a dynamic slug pattern (defaults to `'slug'`). */
export function extractDynamicParamName(slug?: string | null): string {
  if (!slug) return 'slug';
  for (const seg of normalizeSlug(slug).split('/')) {
    const m = seg.match(PARAM_SEG_RE);
    if (m) return m[1];
  }
  return 'slug';
}

/** Ensures a slug ends with `/:slug` (or custom `:paramName`) when dynamic data source is enabled. */
export function ensureDynamicSlugPattern(slug: string, paramName = 'slug'): string {
  const cleanParam = paramName.replace(/^:/, '').trim() || 'slug';
  const normalized = normalizeSlug(slug);
  if (isDynamicSlugPattern(normalized)) return normalized;
  if (normalized === '/') return `/item/:${cleanParam}`;
  return `${normalized}/:${cleanParam}`;
}

/** Removes trailing `/:param` segment when switching a page back to static mode. */
export function stripDynamicSlugPattern(slug: string): string {
  const normalized = normalizeSlug(slug);
  const parts = normalized.split('/').filter(Boolean);
  while (parts.length > 0 && PARAM_SEG_RE.test(parts[parts.length - 1])) {
    parts.pop();
  }
  return parts.length > 0 ? `/${parts.join('/')}` : '/';
}

/** Replaces `/:param` in a dynamic pattern with a concrete sample slug for live preview links. */
export function buildDynamicPreviewPath(patternSlug: string, sampleSlug: string): string {
  const normalized = normalizeSlug(patternSlug);
  const cleanSample = sampleSlug.trim().replace(/^\/+|\/+$/g, '') || 'hermes-kelly-25-red-calfskin';
  return normalized
    .split('/')
    .map((seg) => (PARAM_SEG_RE.test(seg) ? encodeURIComponent(cleanSample) : seg))
    .join('/');
}

/**
 * Matches a dynamic CMS slug pattern (e.g. `/testpage/:slug`) against an actual URL pathname
 * (e.g. `/testpage/hermes-kelly-25-red-calfskin`).
 */
export function matchDynamicPageSlug(
  patternSlug: string,
  actualPathname: string
): { params: Record<string, string>; slugValue: string } | null {
  const patternParts = normalizeSlug(patternSlug).split('/').filter(Boolean);
  const actualParts = normalizeSlug(actualPathname).split('/').filter(Boolean);
  if (patternParts.length === 0 || patternParts.length !== actualParts.length) {
    return null;
  }

  const params: Record<string, string> = {};
  let firstParamVal = '';

  for (let i = 0; i < patternParts.length; i += 1) {
    const pSeg = patternParts[i];
    const aSeg = actualParts[i];
    const paramMatch = pSeg.match(PARAM_SEG_RE);
    if (paramMatch) {
      let decoded = aSeg;
      try {
        decoded = decodeURIComponent(aSeg);
      } catch {
        /* keep raw segment */
      }
      if (!decoded) return null;
      params[paramMatch[1]] = decoded;
      if (!firstParamVal) firstParamVal = decoded;
    } else if (pSeg.toLowerCase() !== aSeg.toLowerCase()) {
      return null;
    }
  }

  if (!firstParamVal) return null;
  return {
    params,
    slugValue: params.slug ?? firstParamVal,
  };
}
