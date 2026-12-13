import { getDataProvider } from '../../providers';
import type { PageRecord, PageRevision, ResolvedPage } from '../../types/cms';

export const pageService = {
  listPublishedPages(): Promise<PageRecord[]> {
    return getDataProvider().listPublishedPages();
  },

  getPublishedPageBySlug(slug: string): Promise<ResolvedPage | null> {
    return getDataProvider().getPublishedPageBySlug(slug);
  },

  getPageRevisions(pageId: string): Promise<PageRevision[]> {
    return getDataProvider().getPageRevisions(pageId);
  },
};
