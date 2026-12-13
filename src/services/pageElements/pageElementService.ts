import { getDataProvider } from '../../providers';
import type { PageElementInstance } from '../../types/cms';

export const pageElementService = {
  listByPageId(pageId: string): Promise<PageElementInstance[]> {
    return getDataProvider().listPageElements(pageId);
  },
};
