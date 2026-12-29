/**
 * First-party pixel & event tracker with native GA4 (`gtag` / `dataLayer`),
 * Meta Pixel (`fbq`), and CRM (`window.PurseTimeEvents`, HubSpot `_hsq`, Segment `analytics`)
 * compatibility. Never sends raw PII (email/name/message) to third-party analytics layers.
 */
import { env } from '../../config/env';
import type { ProductRecord } from '../../types/catalog';
import type { CrmProviderKey, SiteTrackingSettings } from '../../types/site';
import { isAdminPreviewPath } from '../../utils/queryVariables';

export type CanonicalEventName =
  | 'page_view'
  | 'view_item'
  | 'view_item_list'
  | 'select_item'
  | 'begin_inquiry'
  | 'generate_lead'
  | 'search'
  | 'filter_catalog'
  | 'outbound_click';

export interface Ga4EcommerceItem {
  item_id: string;
  item_name: string;
  item_brand?: string;
  item_category?: string;
  item_variant?: string;
  item_list_name?: string;
  index?: number;
}

export interface UtmContext {
  source?: string;
  medium?: string;
  campaign?: string;
}

export interface TrackingEventEnvelope {
  eventId: string;
  eventName: CanonicalEventName;
  timestamp: string;
  sessionId: string;
  pagePath: string;
  pageTitle: string;
  pageLocation: string;
  referrer: string;
  utm: UtmContext;
  productId?: string;
  slug?: string;
  maisonKey?: string;
  items?: Ga4EcommerceItem[];
  properties: Record<string, string | number | boolean>;
  ga4Payload: Record<string, unknown>;
}

export type CrmEventSubscriber = (envelope: TrackingEventEnvelope) => void;

interface PurseTimeEventsBridge {
  subscribe: (subscriber: CrmEventSubscriber) => () => void;
  track: typeof trackEvent;
  getRecentEvents: () => TrackingEventEnvelope[];
  getConfig: () => Required<
    Pick<SiteTrackingSettings, 'firstPartyEnabled' | 'pixelFallbackEnabled' | 'respectDnt'>
  > &
    Pick<SiteTrackingSettings, 'ga4MeasurementId' | 'gtmContainerId' | 'metaPixelId' | 'crmProvider'>;
}

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | unknown[]>;
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    _hsq?: Array<unknown[]>;
    analytics?: {
      track?: (event: string, properties?: Record<string, unknown>) => void;
      page?: (category?: string, name?: string, properties?: Record<string, unknown>) => void;
    };
    PurseTimeEvents?: PurseTimeEventsBridge;
  }
}

const SESSION_KEY = 'pt_analytics_session_v1';
const UTM_KEY = 'pt_analytics_utm_v1';
const GA4_ID_RE = /^G-[A-Z0-9]{4,20}$/;
const GTM_ID_RE = /^GTM-[A-Z0-9]{4,20}$/;
const META_ID_RE = /^\d{8,20}$/;

const subscribers = new Set<CrmEventSubscriber>();
const recentEvents: TrackingEventEnvelope[] = [];
const dedupTimestamps = new Map<string, number>();

let activeConfig: {
  firstPartyEnabled: boolean;
  pixelFallbackEnabled: boolean;
  respectDnt: boolean;
  ga4MeasurementId: string;
  gtmContainerId: string;
  metaPixelId: string;
  crmProvider: CrmProviderKey;
} = {
  firstPartyEnabled: true,
  pixelFallbackEnabled: true,
  respectDnt: false,
  ga4MeasurementId: '',
  gtmContainerId: '',
  metaPixelId: '',
  crmProvider: 'custom',
};

let loadedGa4Id = '';
let loadedGtmId = '';
let loadedMetaId = '';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const next = `sess-${generateId()}`;
    window.sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return `sess-${Date.now().toString(36)}`;
  }
}

function readUtmContext(): UtmContext {
  if (typeof window === 'undefined') return {};
  try {
    const params = new URLSearchParams(window.location.search);
    const source = (params.get('utm_source') || '').trim().slice(0, 120);
    const medium = (params.get('utm_medium') || '').trim().slice(0, 120);
    const campaign = (params.get('utm_campaign') || '').trim().slice(0, 120);
    if (source || medium || campaign) {
      const fresh: UtmContext = {
        ...(source ? { source } : {}),
        ...(medium ? { medium } : {}),
        ...(campaign ? { campaign } : {}),
      };
      window.sessionStorage.setItem(UTM_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const stored = window.sessionStorage.getItem(UTM_KEY);
    return stored ? (JSON.parse(stored) as UtmContext) : {};
  } catch {
    return {};
  }
}

function isTrackingSuppressed(pathname?: string): boolean {
  if (typeof window === 'undefined') return true;
  const path = pathname ?? window.location.pathname;
  if (isAdminPreviewPath(path)) return true;
  if (activeConfig.respectDnt) {
    const dnt =
      navigator.doNotTrack ||
      (window as unknown as { doNotTrack?: string }).doNotTrack ||
      '';
    if (dnt === '1' || dnt === 'yes') return true;
  }
  return false;
}

function ensureGa4Loaded(measurementId: string): void {
  if (typeof document === 'undefined' || !GA4_ID_RE.test(measurementId)) return;
  if (loadedGa4Id === measurementId) return;
  loadedGa4Id = measurementId;

  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
  window.gtag('js', new Date());
  window.gtag('config', measurementId, { send_page_view: false, anonymize_ip: true });

  const id = `pt-ga4-${measurementId}`;
  if (!document.getElementById(id)) {
    const script = document.createElement('script');
    script.id = id;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }
}

function ensureGtmLoaded(containerId: string): void {
  if (typeof document === 'undefined' || !GTM_ID_RE.test(containerId)) return;
  if (loadedGtmId === containerId) return;
  loadedGtmId = containerId;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });

  const id = `pt-gtm-${containerId}`;
  if (!document.getElementById(id)) {
    const script = document.createElement('script');
    script.id = id;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(containerId)}`;
    document.head.appendChild(script);
  }
}

function ensureMetaPixelLoaded(pixelId: string): void {
  if (typeof document === 'undefined' || !META_ID_RE.test(pixelId)) return;
  if (loadedMetaId === pixelId) return;
  loadedMetaId = pixelId;

  if (typeof window.fbq !== 'function') {
    const queue: unknown[][] = [];
    const fbqShim = (...args: unknown[]) => {
      queue.push(args);
    };
    (fbqShim as unknown as { queue?: unknown[][]; version?: string; loaded?: boolean }).queue = queue;
    (fbqShim as unknown as { version?: string }).version = '2.0';
    (fbqShim as unknown as { loaded?: boolean }).loaded = true;
    window.fbq = fbqShim;
  }
  window.fbq('init', pixelId);

  const id = `pt-meta-pixel-${pixelId}`;
  if (!document.getElementById(id)) {
    const script = document.createElement('script');
    script.id = id;
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }
}

export function configureTracker(settings?: SiteTrackingSettings | null): void {
  if (!settings) return;
  activeConfig = {
    firstPartyEnabled: settings.firstPartyEnabled ?? true,
    pixelFallbackEnabled: settings.pixelFallbackEnabled ?? true,
    respectDnt: settings.respectDnt ?? false,
    ga4MeasurementId: (settings.ga4MeasurementId || '').trim().toUpperCase(),
    gtmContainerId: (settings.gtmContainerId || '').trim().toUpperCase(),
    metaPixelId: (settings.metaPixelId || '').trim(),
    crmProvider: (
      ['custom', 'hubspot', 'segment', 'salesforce', 'zoho'].includes(
        (settings.crmProvider || '').trim().toLowerCase()
      )
        ? (settings.crmProvider || '').trim().toLowerCase()
        : 'custom'
    ) as CrmProviderKey,
  };

  if (typeof window !== 'undefined' && !isAdminPreviewPath(window.location.pathname)) {
    if (activeConfig.ga4MeasurementId) ensureGa4Loaded(activeConfig.ga4MeasurementId);
    if (activeConfig.gtmContainerId) ensureGtmLoaded(activeConfig.gtmContainerId);
    if (activeConfig.metaPixelId) ensureMetaPixelLoaded(activeConfig.metaPixelId);
  }
}

export function productToGa4Item(
  product: ProductRecord,
  options?: { listName?: string; index?: number }
): Ga4EcommerceItem {
  return {
    item_id: product.id,
    item_name: product.fullName || product.title,
    item_brand: product.maison,
    item_category: product.silhouette || 'handbag',
    item_variant: product.hardware || product.material || undefined,
    ...(options?.listName ? { item_list_name: options.listName } : {}),
    ...(typeof options?.index === 'number' ? { index: options.index } : {}),
  };
}

function sendPixelBeacon(envelope: TrackingEventEnvelope): void {
  if (typeof window === 'undefined' || env.apiStaticJson) return;
  const qs = new URLSearchParams();
  qs.set('e', envelope.eventName);
  qs.set('eid', envelope.eventId);
  qs.set('sid', envelope.sessionId);
  if (envelope.pagePath) qs.set('p', envelope.pagePath);
  if (envelope.pageTitle) qs.set('t', envelope.pageTitle.slice(0, 120));
  if (envelope.productId) qs.set('pid', envelope.productId);
  if (envelope.slug) qs.set('s', envelope.slug);
  if (envelope.maisonKey) qs.set('m', envelope.maisonKey);
  if (envelope.utm.source) qs.set('us', envelope.utm.source);
  if (envelope.utm.medium) qs.set('um', envelope.utm.medium);
  if (envelope.utm.campaign) qs.set('uc', envelope.utm.campaign);
  const img = new Image(1, 1);
  img.decoding = 'async';
  img.src = `${env.apiBaseUrl}/analytics/pixel.gif?${qs.toString()}`;
}

function sendFirstPartyEvent(envelope: TrackingEventEnvelope): void {
  if (!activeConfig.firstPartyEnabled || env.apiStaticJson || typeof window === 'undefined') return;
  const endpoint = `${env.apiBaseUrl}/analytics/track`;
  const body = JSON.stringify({
    eventName: envelope.eventName,
    eventId: envelope.eventId,
    sessionId: envelope.sessionId,
    pagePath: envelope.pagePath,
    pageTitle: envelope.pageTitle,
    referrer: envelope.referrer,
    utm: envelope.utm,
    productId: envelope.productId,
    slug: envelope.slug,
    maisonKey: envelope.maisonKey,
    sourceChannel: 'event',
    properties: envelope.properties,
  });

  // Prefer fetch with keepalive (clean application/json) and fallback to 1x1 pixel GIF on failure
  if (typeof fetch === 'function') {
    void fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: env.apiWithCredentials ? 'include' : 'omit',
    })
      .then((res) => {
        if (!res.ok && activeConfig.pixelFallbackEnabled) {
          sendPixelBeacon(envelope);
        }
      })
      .catch(() => {
        if (activeConfig.pixelFallbackEnabled) {
          sendPixelBeacon(envelope);
        }
      });
    return;
  }

  if (activeConfig.pixelFallbackEnabled) {
    sendPixelBeacon(envelope);
  }
}

function forwardToGa4AndDataLayer(envelope: TrackingEventEnvelope): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];

  const isEcommerce =
    envelope.eventName === 'view_item' ||
    envelope.eventName === 'view_item_list' ||
    envelope.eventName === 'select_item';

  if (isEcommerce) {
    // GA4 / GTM best practice: clear previous ecommerce object before pushing new items
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: envelope.eventName,
      event_id: envelope.eventId,
      ecommerce: {
        items: envelope.items ?? [],
        ...(envelope.properties.item_list_name
          ? { item_list_name: envelope.properties.item_list_name }
          : {}),
      },
      ...envelope.properties,
    });
  } else {
    window.dataLayer.push({
      event: envelope.eventName,
      event_id: envelope.eventId,
      ...envelope.ga4Payload,
    });
  }

  if (typeof window.gtag === 'function') {
    window.gtag('event', envelope.eventName, envelope.ga4Payload);
  }
}

function forwardToMetaAndCrm(envelope: TrackingEventEnvelope): void {
  if (typeof window === 'undefined') return;

  // Meta Pixel standard event mapping
  if (typeof window.fbq === 'function') {
    if (envelope.eventName === 'page_view') {
      window.fbq('track', 'PageView', {}, { eventID: envelope.eventId });
    } else if (envelope.eventName === 'view_item') {
      window.fbq(
        'track',
        'ViewContent',
        {
          content_ids: envelope.productId ? [envelope.productId] : [],
          content_name: envelope.items?.[0]?.item_name,
          content_type: 'product',
          content_category: envelope.items?.[0]?.item_brand,
        },
        { eventID: envelope.eventId }
      );
    } else if (envelope.eventName === 'begin_inquiry') {
      window.fbq('track', 'InitiateCheckout', envelope.properties, { eventID: envelope.eventId });
    } else if (envelope.eventName === 'generate_lead') {
      window.fbq('track', 'Lead', envelope.properties, { eventID: envelope.eventId });
    }
  }

  // Segment / RudderStack / Analytics.js compatible bridge
  if (window.analytics && typeof window.analytics.track === 'function') {
    if (envelope.eventName === 'page_view' && typeof window.analytics.page === 'function') {
      window.analytics.page(undefined, envelope.pageTitle, {
        path: envelope.pagePath,
        url: envelope.pageLocation,
        referrer: envelope.referrer,
      });
    } else {
      window.analytics.track(envelope.eventName, {
        eventId: envelope.eventId,
        sessionId: envelope.sessionId,
        pagePath: envelope.pagePath,
        items: envelope.items,
        ...envelope.properties,
      });
    }
  }

  // HubSpot Tracking Code (_hsq) bridge
  if (Array.isArray(window._hsq)) {
    if (envelope.eventName === 'page_view') {
      window._hsq.push(['setPath', envelope.pagePath]);
      window._hsq.push(['trackPageView']);
    } else {
      window._hsq.push([
        'trackCustomBehavioralEvent',
        {
          name: `pursetime_${envelope.eventName}`,
          properties: {
            page_path: envelope.pagePath,
            product_id: envelope.productId ?? '',
            maison: envelope.maisonKey ?? '',
            ...envelope.properties,
          },
        },
      ]);
    }
  }

  // Browser CustomEvent + registered JS CRM adapters
  try {
    window.dispatchEvent(new CustomEvent('pursetime:event', { detail: envelope }));
  } catch {
    /* ignore */
  }
  subscribers.forEach((fn) => {
    try {
      fn(envelope);
    } catch {
      /* isolate subscriber errors */
    }
  });
}

export interface TrackEventOptions {
  pagePath?: string;
  pageTitle?: string;
  productId?: string;
  slug?: string;
  maisonKey?: string;
  items?: Ga4EcommerceItem[];
  properties?: Record<string, string | number | boolean | undefined>;
  /** Deduplication key (suppresses duplicate emissions within 1.5s, e.g. React StrictMode double effect). */
  dedupKey?: string;
}

export function trackEvent(
  eventName: CanonicalEventName,
  options: TrackEventOptions = {}
): TrackingEventEnvelope | null {
  if (typeof window === 'undefined') return null;
  const pagePath = options.pagePath || window.location.pathname || '/';
  if (isTrackingSuppressed(pagePath)) return null;

  if (options.dedupKey) {
    const now = Date.now();
    const prev = dedupTimestamps.get(options.dedupKey) ?? 0;
    if (now - prev < 1500) return null;
    dedupTimestamps.set(options.dedupKey, now);
  }

  const cleanProps: Record<string, string | number | boolean> = {};
  if (options.properties) {
    Object.entries(options.properties).forEach(([k, v]) => {
      if (v !== undefined && v !== null) cleanProps[k] = v;
    });
  }

  const pageTitle = options.pageTitle || document.title || 'Purse TIME';
  const pageLocation = window.location.href;
  const referrer = document.referrer || '';
  const utm = readUtmContext();

  const ga4Payload: Record<string, unknown> = {
    page_path: pagePath,
    page_title: pageTitle,
    page_location: pageLocation,
    ...(referrer ? { page_referrer: referrer } : {}),
    ...(options.items && options.items.length > 0 ? { items: options.items } : {}),
    ...cleanProps,
  };

  const envelope: TrackingEventEnvelope = {
    eventId: generateId(),
    eventName,
    timestamp: new Date().toISOString(),
    sessionId: getSessionId(),
    pagePath,
    pageTitle,
    pageLocation,
    referrer,
    utm,
    productId: options.productId,
    slug: options.slug,
    maisonKey: options.maisonKey,
    items: options.items,
    properties: cleanProps,
    ga4Payload,
  };

  recentEvents.unshift(envelope);
  if (recentEvents.length > 50) recentEvents.pop();

  sendFirstPartyEvent(envelope);
  forwardToGa4AndDataLayer(envelope);
  forwardToMetaAndCrm(envelope);

  return envelope;
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  trackEvent('page_view', {
    pagePath,
    pageTitle,
    dedupKey: `page_view:${pagePath}`,
  });
}

export function trackProductView(product: ProductRecord, pagePath?: string): void {
  const path = pagePath || `/product/${encodeURIComponent(product.slug)}`;
  trackEvent('view_item', {
    pagePath: path,
    productId: product.id,
    slug: product.slug,
    maisonKey: product.maisonKey,
    items: [productToGa4Item(product)],
    properties: {
      item_id: product.id,
      item_name: product.fullName || product.title,
      item_brand: product.maison,
    },
    dedupKey: `view_item:${product.id}:${path}`,
  });
}

export function trackProductListView(items: ProductRecord[], listName: string): void {
  if (!items || items.length === 0) return;
  trackEvent('view_item_list', {
    items: items.slice(0, 12).map((p, idx) => productToGa4Item(p, { listName, index: idx })),
    properties: {
      item_list_name: listName,
      item_count: items.length,
    },
    dedupKey: `view_item_list:${listName}:${items.map((i) => i.id).join(',')}`,
  });
}

export function trackProductSelect(
  product: ProductRecord,
  listName: string,
  index?: number
): void {
  trackEvent('select_item', {
    productId: product.id,
    slug: product.slug,
    maisonKey: product.maisonKey,
    items: [productToGa4Item(product, { listName, index })],
    properties: {
      item_list_name: listName,
      item_id: product.id,
      item_brand: product.maison,
    },
  });
}

export function trackBeginInquiry(product?: ProductRecord | null): void {
  trackEvent('begin_inquiry', {
    productId: product?.id,
    slug: product?.slug,
    maisonKey: product?.maisonKey,
    items: product ? [productToGa4Item(product)] : undefined,
    properties: {
      inquiry_type: product ? 'product' : 'general',
      ...(product ? { item_id: product.id, item_brand: product.maison } : {}),
    },
  });
}

export function trackLeadGenerated(params: {
  referenceId?: string;
  product?: ProductRecord | null;
  leadSource?: string;
}): void {
  const { referenceId, product, leadSource = 'inquiry_modal' } = params;
  // Strictly omit PII (email, name, message) from client analytics / GA4 dataLayer
  trackEvent('generate_lead', {
    productId: product?.id,
    slug: product?.slug,
    maisonKey: product?.maisonKey,
    items: product ? [productToGa4Item(product)] : undefined,
    properties: {
      lead_source: leadSource,
      inquiry_type: product ? 'product' : 'general',
      ...(referenceId ? { reference_id: referenceId } : {}),
      ...(product ? { item_id: product.id, item_brand: product.maison } : {}),
    },
  });
}

export function trackCatalogSearch(params: {
  searchTerm?: string;
  maison?: string;
  silhouette?: string;
  hardware?: string;
}): void {
  const term = (params.searchTerm || '').trim();
  if (term) {
    trackEvent('search', {
      maisonKey: params.maison && params.maison !== 'all' ? params.maison : undefined,
      properties: { search_term: term.slice(0, 100) },
      dedupKey: `search:${term.toLowerCase()}`,
    });
  } else {
    trackEvent('filter_catalog', {
      maisonKey: params.maison && params.maison !== 'all' ? params.maison : undefined,
      properties: {
        ...(params.maison && params.maison !== 'all' ? { maison: params.maison } : {}),
        ...(params.silhouette && params.silhouette !== 'all' ? { silhouette: params.silhouette } : {}),
        ...(params.hardware && params.hardware !== 'all' ? { hardware: params.hardware } : {}),
      },
      dedupKey: `filter:${params.maison ?? ''}:${params.silhouette ?? ''}:${params.hardware ?? ''}`,
    });
  }
}

export function subscribeToEvents(subscriber: CrmEventSubscriber): () => void {
  subscribers.add(subscriber);
  return () => {
    subscribers.delete(subscriber);
  };
}

if (typeof window !== 'undefined') {
  window.PurseTimeEvents = {
    subscribe: subscribeToEvents,
    track: trackEvent,
    getRecentEvents: () => [...recentEvents],
    getConfig: () => ({ ...activeConfig }),
  };
}
