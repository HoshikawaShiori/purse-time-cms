import { getDataProvider } from '../../providers';
import type { CatalogFilterParams, ProductRecord } from '../../types/catalog';
import type { InquiryPayload, InquiryResult } from '../../types/site';

export const catalogService = {
  listProducts(filters?: CatalogFilterParams): Promise<ProductRecord[]> {
    return getDataProvider().listProducts(filters);
  },

  getProductById(id: string): Promise<ProductRecord | null> {
    return getDataProvider().getProductById(id);
  },

  getProductBySlug(slug: string): Promise<ProductRecord | null> {
    return getDataProvider().getProductBySlug(slug);
  },

  submitInquiry(payload: InquiryPayload): Promise<InquiryResult> {
    return getDataProvider().submitInquiry(payload);
  },
};
