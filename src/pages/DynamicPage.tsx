import React, { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { PageErrorState, PageLoadingState } from '../components/common/StateFeedback';
import { SiteLayout } from '../components/layout/SiteLayout';
import { env } from '../config/env';
import { useShowroom } from '../context/ShowroomContext';
import { PageRenderer } from '../renderer/PageRenderer';
import { SeoHead } from '../seo/SeoHead';
import { pageService } from '../services/pages/pageService';
import type { ResolvedPage } from '../types/cms';
import { NotFoundPage } from './NotFoundPage';

interface DynamicPageProps {
  /** Explicit CMS slug override (e.g. '/product' for '/product/:slug'). */
  slugOverride?: string;
  /** Pre-resolved page injected during SSR prerendering. */
  ssrPage?: ResolvedPage | null;
}

export const DynamicPage: React.FC<DynamicPageProps> = ({ slugOverride, ssrPage }) => {
  const location = useLocation();
  const { setActiveSpyId } = useShowroom();
  const targetSlug = slugOverride ?? (location.pathname || '/');

  const initialMatch = ssrPage && ssrPage.page.slug === targetSlug ? ssrPage : null;
  const [resolved, setResolved] = useState<ResolvedPage | null>(initialMatch);
  const [loading, setLoading] = useState(!initialMatch);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const data = await pageService.getPublishedPageBySlug(targetSlug);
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
    if (initialMatch && resolved?.page.slug === targetSlug) {
      return;
    }
    void loadPage();
  }, [targetSlug, loadPage, initialMatch, resolved?.page.slug]);

  /* Scroll to hash anchor or top on navigation */
  useEffect(() => {
    if (loading) return;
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
  }, [location.pathname, location.hash, loading]);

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

  if (loading) {
    return (
      <SiteLayout pageVariant="inner">
        <PageLoadingState />
      </SiteLayout>
    );
  }

  if (error) {
    return (
      <SiteLayout pageVariant="inner">
        <PageErrorState message={error} onRetry={() => void loadPage()} />
      </SiteLayout>
    );
  }

  if (notFound || !resolved) {
    return <NotFoundPage />;
  }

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

  return (
    <SiteLayout pageVariant={resolved.page.pageVariant}>
      <SeoHead
        seo={{
          ...resolved.page.seoMetadata,
          jsonLd: resolved.page.seoMetadata.jsonLd ?? websiteJsonLd,
        }}
      />
      <PageRenderer elements={resolved.elements} />
    </SiteLayout>
  );
};
