/**
 * Validates CMS-provided URLs to block unsafe schemes (e.g. javascript:, vbscript:).
 * Allows relative paths, hash anchors, http(s) URLs, and safe inline image data URIs.
 */
export function sanitizeUrl(raw?: string | null, fallback = '#'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return trimmed;
    }
  } catch {
    return fallback;
  }

  return fallback;
}

export function isExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url) || /^mailto:/i.test(url);
}
