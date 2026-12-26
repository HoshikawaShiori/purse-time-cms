import type { NavigateFunction } from 'react-router-dom';

/**
 * Resolves the target section ID from either `sectionId` or a `#hash` in `href`.
 */
export function resolveSectionAnchor(sectionId?: string, href?: string): string {
  const fromField = (sectionId ?? '').trim().replace(/^#/, '');
  if (fromField) return fromField;
  const rawHref = (href ?? '').trim();
  const hashIdx = rawHref.indexOf('#');
  if (hashIdx >= 0) {
    return rawHref.slice(hashIdx + 1).trim();
  }
  return '';
}

/**
 * Scrolls smoothly to an element by ID within the given document, or navigates to `/#id`
 * when the section lives on another route.
 */
export function scrollToSectionOrNavigate(
  sectionId: string,
  fallbackHref: string | undefined,
  doc: Document,
  navigate: NavigateFunction,
  currentPath: string
): void {
  const cleanId = sectionId.replace(/^#/, '').trim();
  if (!cleanId) return;
  const target = doc.getElementById(cleanId);
  if (target) {
    const win = doc.defaultView ?? window;
    const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  const basePath =
    fallbackHref && fallbackHref.startsWith('/') && !fallbackHref.startsWith('/#')
      ? fallbackHref.split('#')[0]
      : currentPath === '/'
        ? '/'
        : '/';
  navigate(`${basePath}#${cleanId}`);
}
