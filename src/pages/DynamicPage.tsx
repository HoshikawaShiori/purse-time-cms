import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PageErrorState, PageLoadingState } from '../components/common/StateFeedback';
import { env } from '../config/env';
import { PageDynamicDataProvider } from '../context/PageDynamicDataContext';
import { useShowroom } from '../context/ShowroomContext';
import { PageRenderer } from '../renderer/PageRenderer';
import { SeoHead } from '../seo/SeoHead';
import { trackPageView, trackProductView } from '../services/analytics/tracker';
import { catalogService } from '../services/catalog/catalogService';
import { pageService } from '../services/pages/pageService';
import { resolvePageShell } from '../shared/resolvePageShell';
import type { ProductRecord } from '../types/catalog';
import type { ResolvedPage } from '../types/cms';
import { isDynamicSlugPattern } from '../utils/dynamicRouteMatch';
import { NotFoundPage } from './NotFoundPage';

interface DynamicPageProps {
  /** Explicit CMS slug override (e.g. '/product' for '/product/:slug'). */
  slugOverride?: string;
  /** Pre-resolved page injected during SSR prerendering. */
  ssrPage?: ResolvedPage | null;
}

export const DynamicPage: React.FC<DynamicPageProps> = ({ slugOverride, ssrPage }) => {
  const location = useLocation();
  const {
    navigation,
    siteSettings,
    globalElements,
    setActiveSpyId,
    setPageVariant,
    setHeaderOverride,
    setFooterOverride,
    setMenuOverride,
    setActivePageRecord,
  } = useShowroom();
  const targetSlug = slugOverride ?? (location.pathname || '/');

  const initialMatch =
    (ssrPage && ssrPage.page.slug === targetSlug ? ssrPage : null) ??
    pageService.peekCachedPage(targetSlug) ??
    null;
  const [resolved, setResolved] = useState<ResolvedPage | null>(initialMatch);
  const [resolvedTarget, setResolvedTarget] = useState<string | null>(
    initialMatch ? targetSlug : null
  );
  const [loading, setLoading] = useState(!initialMatch);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dynamicProduct, setDynamicProduct] = useState<ProductRecord | null>(null);
  const [dynamicMissing, setDynamicMissing] = useState(false);

  const loadPage = useCallback(async () => {
    const cached = pageService.peekCachedPage(targetSlug);
    if (cached !== undefined) {
      setResolved(cached);
      setResolvedTarget(targetSlug);
      setNotFound(!cached);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const data = await pageService.getPublishedPageBySlug(targetSlug);
      setResolvedTarget(targetSlug);
      if (!data) {
        setResolved(null);
        setNotFound(true);
      } else {
        setResolved(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch page configuration.');
    } finally {
      setLoading(false);
    }
  }, [targetSlug]);

  useEffect(() => {
    if (resolvedTarget === targetSlug && !notFound) {
      setLoading(false);
      return;
    }
    void loadPage();
  }, [targetSlug, loadPage, resolvedTarget, notFound]);

  /* Resolve live entity data when the matched page is a dynamic `:slug` page (e.g. `/testpage/:slug`) */
  const isDynamicPage = Boolean(
    resolved && (resolved.page.dataSource?.enabled || isDynamicSlugPattern(resolved.page.slug))
  );
  const matchedSlugValue = resolved?.matchedSlugValue ?? null;

  useEffect(() => {
    if (!isDynamicPage || !matchedSlugValue) {
      setDynamicProduct(null);
      setDynamicMissing(false);
      return;
    }
    let active = true;
    setDynamicMissing(false);
    void catalogService
      .getProductBySlug(matchedSlugValue)
      .then((item) => {
        if (!active) return;
        if (!item && resolved?.page.dataSource?.enabled) {
          setDynamicProduct(null);
          setDynamicMissing(true);
        } else {
          setDynamicProduct(item);
          setDynamicMissing(false);
        }
      })
      .catch(() => {
        if (active) setDynamicProduct(null);
      });
    return () => {
      active = false;
    };
  }, [isDynamicPage, matchedSlugValue, resolved?.page.dataSource?.enabled]);

  /* Scroll smoothly to hash anchor, or cleanly to top once the target route is ready */
  useEffect(() => {
    if (loading || resolvedTarget !== targetSlug) return;
    if (location.hash) {
      const id = location.hash.replace(/^#/, '');
      const target = document.getElementById(id);
      if (target) {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash, loading, resolved?.page.slug, targetSlug]);

  const effectiveShell = useMemo(() => {
    if (!resolved) return null;
    return resolvePageShell({
      page: resolved.page,
      elements: resolved.elements,
      globalElements,
      navigation,
      siteSettings,
    });
  }, [resolved, globalElements, navigation, siteSettings]);

  /* Sync active CMS pageVariant and per-page Header/Footer/Menu overrides into the persistent shell */
  useEffect(() => {
    if (notFound || dynamicMissing) {
      setPageVariant('inner');
      setHeaderOverride(null);
      setFooterOverride(null);
      setMenuOverride(null);
      setActivePageRecord(null);
      return;
    }
    if (resolved?.page.pageVariant) {
      setPageVariant(resolved.page.pageVariant);
    }
    if (resolved?.page) {
      setActivePageRecord(resolved.page);
    }
    if (effectiveShell) {
      setHeaderOverride(effectiveShell.header);
      setFooterOverride(effectiveShell.footer);
      setMenuOverride(effectiveShell.menu);
    }
  }, [
    resolved?.page,
    effectiveShell,
    notFound,
    dynamicMissing,
    setPageVariant,
    setHeaderOverride,
    setFooterOverride,
    setMenuOverride,
    setActivePageRecord,
  ]);

  /* Homepage section scrollspy */
  useEffect(() => {
    if (resolved?.page.pageVariant !== 'home') {
      setActiveSpyId(null);
      return;
    }

    const targets = ['featured', 'contact']
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    const topEl = document.getElementById('top');

    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSpyId(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    targets.forEach((el) => spy.observe(el));

    const topObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setActiveSpyId(null);
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    if (topEl) topObserver.observe(topEl);

    return () => {
      spy.disconnect();
      topObserver.disconnect();
    };
  }, [resolved, setActiveSpyId]);

  /* First-party + GA4/CRM page_view tracking on storefront routes */
  useEffect(() => {
    if (loading || notFound || dynamicMissing || !resolved || resolvedTarget !== targetSlug) return;
    const title = dynamicProduct
      ? dynamicProduct.metaTitle || `${dynamicProduct.fullName} | Purse TIME`
      : resolved.page.seoMetadata.title || resolved.page.title;
    trackPageView(location.pathname || '/', title);
  }, [
    loading,
    notFound,
    dynamicMissing,
    resolved,
    resolvedTarget,
    targetSlug,
    location.pathname,
    dynamicProduct,
  ]);

  /* Track dynamic product page views (for custom `:slug` pages that may not mount ProductDetailSection) */
  useEffect(() => {
    if (!isDynamicPage || !dynamicProduct) return;
    trackProductView(dynamicProduct, location.pathname || undefined);
  }, [isDynamicPage, dynamicProduct, location.pathname]);

  /* Only show full-page loading placeholder when there is no previous page to hold layout */
  if (loading && !resolved) {
    return <PageLoadingState />;
  }

  if (error && !resolved) {
    return <PageErrorState message={error} onRetry={() => void loadPage()} />;
  }

  if (notFound || dynamicMissing || !resolved) {
    return <NotFoundPage />;
  }

  const isTransitioning = loading && resolvedTarget !== targetSlug;

  const websiteJsonLd =
    resolved.page.slug === '/'
      ? {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Purse TIME',
          url: env.siteUrl,
          description: resolved.page.seoMetadata.description,
        }
      : undefined;

  const interpolateSeo = (raw: string | undefined): string | undefined => {
    if (!raw || !dynamicProduct) return raw;
    return raw
      .replace(/\{\{\s*title\s*\}\}/gi, dynamicProduct.title)
      .replace(/\{\{\s*fullName\s*\}\}/gi, dynamicProduct.fullName)
      .replace(/\{\{\s*maison\s*\}\}/gi, dynamicProduct.maison)
      .replace(/\{\{\s*year\s*\}\}/gi, String(dynamicProduct.year));
  };

  const resolvedSeoTitle = dynamicProduct
    ? resolved.page.seoMetadata.title.includes('{{')
      ? interpolateSeo(resolved.page.seoMetadata.title)!
      : dynamicProduct.metaTitle || `${dynamicProduct.fullName} | Purse TIME`
    : resolved.page.seoMetadata.title;

  const resolvedSeoDesc = dynamicProduct
    ? resolved.page.seoMetadata.description.includes('{{')
      ? interpolateSeo(resolved.page.seoMetadata.description)!
      : dynamicProduct.metaDescription || resolved.page.seoMetadata.description
    : resolved.page.seoMetadata.description;

  return (
    <PageDynamicDataProvider
      value={{
        isDynamicPage,
        slugParam: matchedSlugValue,
        product: dynamicProduct,
      }}
    >
      <SeoHead
        seo={{
          ...resolved.page.seoMetadata,
          title: resolvedSeoTitle,
          description: resolvedSeoDesc,
          ogImage: dynamicProduct?.image ?? resolved.page.seoMetadata.ogImage,
          jsonLd: resolved.page.seoMetadata.jsonLd ?? websiteJsonLd,
        }}
      />
      <div
        key={`${resolved.page.slug}:${matchedSlugValue ?? ''}`}
        className={`animate-page-in transition-opacity duration-200 ease-showroom ${
          isTransitioning ? 'opacity-80' : 'opacity-100'
        }`}
      >
        <PageRenderer elements={effectiveShell?.elements ?? resolved.elements} />
      </div>
    </PageDynamicDataProvider>
  );
};
