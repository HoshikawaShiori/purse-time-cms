import type { ExtendedSiteSettings, InquiryRecord } from '../types/admin';
import type { ProductRecord } from '../types/catalog';
import type {
  ElementPreset,
  ElementTypeDefinition,
  GlobalElementRecord,
  PageRecord,
  PageRevision,
  ResolvedPage,
} from '../types/cms';
import type { MediaAsset } from '../providers/types';
import type { NavigationConfig } from '../types/site';
import { clearAllMediaBlobs } from './mediaBlobStore';

export const MOCK_DB_STORAGE_KEY = 'purse_time_cms_mock_db_v1';

export interface MockCmsOverlay {
  pages?: PageRecord[];
  resolvedPages?: Record<string, ResolvedPage>;
  revisions?: PageRevision[];
  products?: ProductRecord[];
  elementTypes?: ElementTypeDefinition[];
  elementPresets?: ElementPreset[];
  globalElements?: GlobalElementRecord[];
  navigation?: NavigationConfig;
  siteSettings?: ExtendedSiteSettings;
  media?: MediaAsset[];
  inquiries?: InquiryRecord[];
}

export function readMockOverlay(): MockCmsOverlay {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MOCK_DB_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as MockCmsOverlay;
  } catch {
    return {};
  }
}

export function writeMockOverlay(patch: Partial<MockCmsOverlay>): MockCmsOverlay {
  if (typeof window === 'undefined') return patch;
  const current = readMockOverlay();
  const next: MockCmsOverlay = {
    ...current,
    ...patch,
    resolvedPages: patch.resolvedPages
      ? { ...(current.resolvedPages ?? {}), ...patch.resolvedPages }
      : current.resolvedPages,
  };
  try {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* Ignore quota errors in private browsing */
  }
  return next;
}

export function removeResolvedPageFromOverlay(slug: string): void {
  if (typeof window === 'undefined') return;
  const current = readMockOverlay();
  if (!current.resolvedPages || !(slug in current.resolvedPages)) return;
  const nextResolved = { ...current.resolvedPages };
  delete nextResolved[slug];
  const next: MockCmsOverlay = {
    ...current,
    resolvedPages: nextResolved,
  };
  try {
    window.localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* Ignore quota errors in private browsing */
  }
}

export function clearMockOverlay(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(MOCK_DB_STORAGE_KEY);
  } catch {
    /* Ignore */
  }
  void clearAllMediaBlobs();
}
