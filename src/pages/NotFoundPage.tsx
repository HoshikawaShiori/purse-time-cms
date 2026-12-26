import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRightIcon } from '../components/common/Icons';
import { SmartLink } from '../components/common/SmartLink';
import { useShowroom } from '../context/ShowroomContext';
import { PageRenderer } from '../renderer/PageRenderer';
import { SeoHead } from '../seo/SeoHead';
import { pageService } from '../services/pages/pageService';
import { resolvePageShell } from '../shared/resolvePageShell';
import type { ResolvedPage } from '../types/cms';

/**
 * Editable 404 Page.
 * Loads the CMS `/404` page (editable under Admin → Pages → "404 — Page Not Found")
 * and falls back gracefully to a default showroom 404 view if `/404` has no enabled sections.
 */
export const NotFoundPage: React.FC = () => {
  const {
    navigation,
    siteSettings,
    globalElements,
    setPageVariant,
    setHeaderOverride,
    setFooterOverride,
    setMenuOverride,
  } = useShowroom();

  const cached = pageService.peekCachedPage('/404') ?? null;
  const [resolved, setResolved] = useState<ResolvedPage | null>(cached);

  useEffect(() => {
    let active = true;
    void pageService
      .getPublishedPageBySlug('/404')
      .then((data) => {
        if (active) setResolved(data);
      })
      .catch(() => {
        if (active) setResolved(null);
      });
    return () => {
      active = false;
    };
  }, []);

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

  useEffect(() => {
    if (resolved?.page.pageVariant) {
      setPageVariant(resolved.page.pageVariant);
    } else {
      setPageVariant('inner');
    }
    if (effectiveShell) {
      setHeaderOverride(effectiveShell.header);
      setFooterOverride(effectiveShell.footer);
      setMenuOverride(effectiveShell.menu);
    }
  }, [
    resolved?.page.pageVariant,
    effectiveShell,
    setPageVariant,
    setHeaderOverride,
    setFooterOverride,
    setMenuOverride,
  ]);

  const hasCmsContent = Boolean(
    resolved && effectiveShell && effectiveShell.elements.some((el) => el.isEnabled)
  );

  if (hasCmsContent && resolved && effectiveShell) {
    return (
      <div className="animate-page-in">
        <SeoHead
          seo={{
            ...resolved.page.seoMetadata,
            title: resolved.page.seoMetadata?.title || 'Page Not Found — Purse TIME',
            description:
              resolved.page.seoMetadata?.description ||
              'The requested showroom page could not be found.',
            robots: resolved.page.seoMetadata?.robots || 'noindex, nofollow',
          }}
        />
        <PageRenderer elements={effectiveShell.elements} />
      </div>
    );
  }

  return (
    <>
      <SeoHead
        seo={{
          title: 'Page Not Found — Purse TIME',
          description: 'The requested showroom page could not be found.',
          robots: 'noindex, nofollow',
        }}
      />
      <section className="py-20 lg:py-32">
        <div className="mx-auto w-full max-w-[1304px] px-6 pt-28 md:px-8">
          <h1 className="font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance">
            Page not found
          </h1>
          <p className="mt-4 max-w-[42ch] text-base text-ink-2">
            The page you are looking for is not available or has moved. Go back home or browse all
            handbags below.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <SmartLink
              href="/"
              className="inline-flex min-h-12 items-center justify-center bg-btn px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98]"
            >
              Back to home
            </SmartLink>
            <SmartLink
              href="/gallery"
              className="group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 hover:text-accent-ink hover:decoration-current"
            >
              Browse all bags
              <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
            </SmartLink>
          </div>
        </div>
      </section>
    </>
  );
};
