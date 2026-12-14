import { getDataProvider } from '../../providers';
import { peekCachedPageBySlug } from '../../providers/apiProvider';
import type { PageRecord, PageRevision, ResolvedPage } from '../../types/cms';

function resolveRouteToCmsSlug(href: string): string | null {
  const pathOnly = href.split('#')[0]?.split('?')[0] ?? '';
  if (!pathOnly || !pathOnly.startsWith('/')) return null;
  if (pathOnly.startsWith('/product/')) return '/product';
  return pathOnly;
}

export const pageService = {
  listPublishedPages(): Promise<PageRecord[]> {
    return getDataProvider().listPublishedPages();
  },

  getPublishedPageBySlug(slug: string): Promise<ResolvedPage | null> {
    return getDataProvider().getPublishedPageBySlug(slug);
  },

  peekCachedPage(slug: string): ResolvedPage | null | undefined {
    return peekCachedPageBySlug(slug);
  },

  prefetchRoute(href: string): void {
    const cmsSlug = resolveRouteToCmsSlug(href);
    if (!cmsSlug) return;
    if (peekCachedPageBySlug(cmsSlug) !== undefined) return;
    void getDataProvider()
      .getPublishedPageBySlug(cmsSlug)
      .catch(() => {
        /* Silent background prefetch */
      });
  },

  getPageRevisions(pageId: string): Promise<PageRevision[]> {
    return getDataProvider().getPageRevisions(pageId);
  },
};
