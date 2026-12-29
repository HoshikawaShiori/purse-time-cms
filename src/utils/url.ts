/**
 * Validates CMS-provided URLs to block unsafe schemes (e.g. javascript:, vbscript:, data:text/html),
 * control characters, and protocol-relative open redirects (//evil.com or /\evil.com).
 * Allows relative paths, hash anchors, http(s)/mailto URLs, IndexedDB media refs, blob URLs,
 * and safe raster image data URIs.
 */
export function sanitizeUrl(raw?: string | null, fallback = '#'): string {
  if (!raw || typeof raw !== 'string') return fallback;
  // Strip ASCII control characters (including tabs/newlines used in open-redirect bypasses)
  const trimmed = raw.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed) return fallback;

  // Explicitly block protocol-relative URLs (//host) and backslash variants (/\host, \/host)
  if (/^[/\\]{2,}/.test(trimmed) || /^\/\\/.test(trimmed)) {
    return fallback;
  }

  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('./') ||
    trimmed.startsWith('../')
  ) {
    return trimmed;
  }

  if (/^idb:\/\/media\/[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('blob:')) {
    return trimmed;
  }

  if (/^data:image\/(png|jpe?g|gif|webp|avif);base64,/i.test(trimmed)) {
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
