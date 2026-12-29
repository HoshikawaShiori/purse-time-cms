import type { CustomScriptsConfig } from './cms';
import type { SiteSettings } from './site';

export type AdminRole = 'admin' | 'editor' | 'viewer';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
}

export type InquiryStatus = 'new' | 'replied' | 'archived';

export interface InquiryRecord {
  id: string;
  referenceId: string;
  pieceId?: string;
  pieceSlug?: string;
  pieceName?: string;
  name: string;
  email: string;
  message?: string;
  status: InquiryStatus;
  notes?: string;
  receivedAt: string;
}

export interface AnalyticsOverview {
  rangeLabel: string;
  kpis: {
    totalProducts: number;
    featuredProducts: number;
    inquiries30d: number;
    inquiriesDeltaPct: number;
    publishedPages: number;
    dossierViews30d: number;
    viewsDeltaPct: number;
    pageViews30d?: number;
    pageViewsDeltaPct?: number;
    uniqueSessions30d?: number;
    inquiryOpens30d?: number;
    conversionRatePct?: number;
  };
  inquiriesByWeek: Array<{ label: string; count: number }>;
  demandByMaison: Array<{ maison: string; key: string; inquiries: number; views: number }>;
  topProducts: Array<{
    id: string;
    slug: string;
    fullName: string;
    maison: string;
    views: number;
    inquiries: number;
  }>;
  eventCounts30d?: Record<string, number>;
  topPages?: Array<{ path: string; views: number }>;
  topSources?: Array<{ source: string; visits: number }>;
}

export interface ExtendedSiteSettings extends SiteSettings {
  siteUrl?: string;
  defaultSeoTitleSuffix?: string;
  defaultOgImage?: string;
  customScripts?: CustomScriptsConfig;
}
