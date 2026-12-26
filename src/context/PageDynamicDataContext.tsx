import React, { createContext, useContext } from 'react';
import type { ProductRecord } from '../types/catalog';

export interface PageDynamicDataValue {
  /** True when the active page is a dynamic `:slug` page (e.g. `/testpage/:slug`). */
  isDynamicPage: boolean;
  /** The resolved `:slug` parameter value from the URL or Page Editor preview selector. */
  slugParam: string | null;
  /** Live handbag record resolved for the current dynamic `:slug` page (if entity === 'product'). */
  product: ProductRecord | null;
}

const DEFAULT_VALUE: PageDynamicDataValue = {
  isDynamicPage: false,
  slugParam: null,
  product: null,
};

const PageDynamicDataContext = createContext<PageDynamicDataValue>(DEFAULT_VALUE);

export const PageDynamicDataProvider: React.FC<{
  value: PageDynamicDataValue;
  children: React.ReactNode;
}> = ({ value, children }) => (
  <PageDynamicDataContext.Provider value={value}>{children}</PageDynamicDataContext.Provider>
);

export function usePageDynamicData(): PageDynamicDataValue {
  return useContext(PageDynamicDataContext);
}
