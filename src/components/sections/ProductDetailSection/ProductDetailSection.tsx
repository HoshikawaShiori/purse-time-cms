import React, { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { env } from '../../../config/env';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import { SeoHead } from '../../../seo/SeoHead';
import { catalogService } from '../../../services/catalog/catalogService';
import type { ProductRecord } from '../../../types/catalog';
import type { ProductDetailContent, ProductDetailSettings } from '../../../types/cms';
import { ArrowLeftIcon, ArrowRightIcon, CloseIcon, ExpandIcon } from '../../common/Icons';
import { SmartLink } from '../../common/SmartLink';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

/**
 * Dynamic CMS product detail element.
 * Fetches the requested handbag record by customizable slug via `catalogService.getProductBySlug()`
 * and related pieces from `catalogService.listProducts()` dynamically.
 */
export const ProductDetailSection: React.FC<
  SectionComponentProps<ProductDetailContent, ProductDetailSettings>
> = ({ instanceId, content, settings }) => {
  const { ssrProducts, openInquiry } = useShowroom();
  const { slug: paramSlug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const requestedSlug = (paramSlug || searchParams.get('slug') || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '');

  const initialPiece =
    ssrProducts && ssrProducts.length > 0
      ? ssrProducts.find((item) => item.slug.toLowerCase() === requestedSlug) ||
        ssrProducts.find((item) => item.id.toLowerCase() === requestedSlug) ||
        ssrProducts[0]
      : null;

  const [piece, setPiece] = useState<ProductRecord | null>(initialPiece);
  const [loading, setLoading] = useState(!initialPiece);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const lightboxRef = useRef<HTMLDialogElement | null>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement | null>(null);
  const openTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;
    if (lightboxOpen) {
      document.documentElement.classList.add('is-locked');
      if (!dialog.open) {
        dialog.showModal();
        lightboxCloseRef.current?.focus();
      }
    } else {
      document.documentElement.classList.remove('is-locked');
      if (dialog.open) {
        dialog.close();
      }
    }
    return () => {
      document.documentElement.classList.remove('is-locked');
    };
  }, [lightboxOpen]);

  const closeLightbox = () => {
    setLightboxOpen(false);
    requestAnimationFrame(() => openTriggerRef.current?.focus());
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    const fetchPiece = async () => {
      try {
        let found: ProductRecord | null = null;
        if (requestedSlug) {
          found = await catalogService.getProductBySlug(requestedSlug);
        }
        if (!found) {
          const fallbackList = await catalogService.listProducts({ limit: 1 });
          found = fallbackList[0] ?? null;
        }
        if (!active) return;
        setPiece(found);
        setActiveIndex(0);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load handbag details.');
      } finally {
        if (active) setLoading(false);
      }
    };

    void fetchPiece();
    return () => {
      active = false;
    };
  }, [requestedSlug]);

  const relatedLimit = settings?.dataSource?.relatedLimit ?? settings?.relatedCount ?? 3;
  const { items: related } = useProductsQuery(
    {
      excludeId: piece?.id,
      limit: relatedLimit,
      sort: 'curated',
    },
    ssrProducts
  );

  if (error) {
    return (
      <section className="pt-[calc(var(--nav-h)+56px)] pb-24" role="alert">
        <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8">
          <h1 className="font-script text-4xl font-normal text-heading">Unable to load piece</h1>
          <p className="mt-4 text-ink-2">{error}</p>
        </div>
      </section>
    );
  }

  if (loading && !piece) {
    return (
      <section className="pt-[calc(var(--nav-h)+56px)] pb-24" aria-busy="true">
        <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8">
          <p className="text-base text-ink-2">Loading handbag dossier…</p>
        </div>
      </section>
    );
  }

  if (!piece) {
    return (
      <section className="pt-[calc(var(--nav-h)+56px)] pb-24">
        <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8">
          <h1 className="font-script text-4xl font-normal text-heading">Piece not found</h1>
          <p className="mt-4 text-ink-2">This handbag is no longer in the showroom catalog.</p>
          <SmartLink
            href="/gallery"
            className="mt-6 inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px]"
          >
            Browse available pieces
          </SmartLink>
        </div>
      </section>
    );
  }

  const gallery = piece.gallery;
  const activePhoto = gallery[activeIndex] ?? gallery[0];
  const headingId = `${instanceId}-title`;
  const enableLightbox = settings?.enableLightbox ?? true;

  const canonicalSlug = encodeURIComponent(piece.slug);
  const metaTitle = piece.metaTitle?.trim() || `${piece.title} — ${piece.maison} | Purse TIME`;
  const metaDescription =
    piece.metaDescription?.trim() ||
    `${piece.fullName} (${piece.origin}) — ${piece.spec}. View photographs and inquire directly with Purse TIME.`;

  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: piece.fullName,
    brand: { '@type': 'Brand', name: piece.maison },
    description: metaDescription,
    image: gallery.map((g) => g.src),
    url: `${env.siteUrl}/product/${canonicalSlug}`,
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' && activeIndex < gallery.length - 1) {
      e.preventDefault();
      setActiveIndex(activeIndex + 1);
    } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
      e.preventDefault();
      setActiveIndex(activeIndex - 1);
    }
  };

  const specRows: Array<[string, string]> = [
    ['Maison', piece.maison],
    ['Material', piece.material],
    ['Hardware', piece.hardware],
    ['Origin & year', piece.origin],
    ['Condition', piece.condition],
  ];

  return (
    <>
      <SeoHead
        seo={{
          title: metaTitle,
          description: metaDescription,
          canonicalPath: `/product/${canonicalSlug}`,
          ogTitle: metaTitle,
          ogDescription: metaDescription,
          ogImage: activePhoto?.src,
          ogType: 'product',
          twitterCard: 'summary_large_image',
          jsonLd: productJsonLd,
        }}
      />

      <section
        aria-labelledby={headingId}
        className="pt-[calc(var(--nav-h)+32px)] pb-20 md:pt-[calc(var(--nav-h)+56px)] md:pb-24 lg:pb-32"
      >
        <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8">
          <nav className="mb-6 md:mb-8" aria-label="Breadcrumb">
            <SmartLink
              href={content.backHref || '/gallery'}
              className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink-2 transition-colors duration-150 hover:text-accent-ink"
            >
              <ArrowLeftIcon className="transition-transform duration-150 ease-showroom group-hover:-translate-x-1" />
              {content.backLabel || 'Back to collection gallery'}
            </SmartLink>
          </nav>

          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <div
              id="productGallery"
              role="region"
              aria-roledescription="image gallery"
              aria-label="Product photographs"
              tabIndex={0}
              onKeyDown={handleKeyDown}
              className="grid gap-4"
            >
              <div className="border border-hairline bg-surface p-2 md:p-3">
                <div className="relative aspect-[4/5] overflow-hidden border border-gold/25 bg-raised">
                  {enableLightbox ? (
                    <button
                      ref={openTriggerRef}
                      type="button"
                      id="galleryOpenLightbox"
                      aria-label={`Open full-screen view of ${activePhoto.alt}`}
                      onClick={() => setLightboxOpen(true)}
                      className="group relative block h-full w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-rose"
                    >
                      <img
                        id="galleryMainImg"
                        src={activePhoto.src}
                        alt={activePhoto.alt}
                        width={1400}
                        height={1750}
                        {...({ fetchpriority: 'high' } as Record<string, string>)}
                        style={activePhoto.pos ? { objectPosition: activePhoto.pos } : undefined}
                        className="h-full w-full object-cover transition-opacity duration-150 ease-showroom"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute top-4 right-4 inline-flex h-10 items-center gap-2 border border-gold/35 bg-[#FAF8F5]/92 px-3 text-xs font-medium text-charcoal backdrop-blur-sm transition-colors duration-150 ease-showroom group-hover:border-rose group-hover:bg-rose group-hover:text-white"
                      >
                        <ExpandIcon />
                        <span className="hidden sm:inline">View full size</span>
                      </span>
                    </button>
                  ) : (
                    <img
                      id="galleryMainImg"
                      src={activePhoto.src}
                      alt={activePhoto.alt}
                      width={1400}
                      height={1750}
                      {...({ fetchpriority: 'high' } as Record<string, string>)}
                      style={activePhoto.pos ? { objectPosition: activePhoto.pos } : undefined}
                      className="h-full w-full object-cover transition-opacity duration-150 ease-showroom"
                    />
                  )}
                  <div className="absolute right-4 bottom-4 flex items-center gap-2 border border-gold/35 bg-[#FAF8F5]/92 p-1.5 text-charcoal backdrop-blur-sm">
                    <button
                      type="button"
                      id="galleryPrev"
                      aria-label="Previous photograph"
                      disabled={activeIndex === 0}
                      onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                      className="inline-grid h-10 w-10 cursor-pointer place-items-center border border-navy/25 text-navy transition-colors duration-150 hover:border-gold hover:bg-[#EFEBE3] disabled:cursor-default disabled:opacity-35"
                    >
                      <ArrowLeftIcon />
                    </button>
                    <span
                      id="galleryCounter"
                      aria-live="polite"
                      className="min-w-14 text-center text-xs font-medium text-charcoal"
                    >
                      {activeIndex + 1} of {gallery.length}
                    </span>
                    <button
                      type="button"
                      id="galleryNext"
                      aria-label="Next photograph"
                      disabled={activeIndex === gallery.length - 1}
                      onClick={() => setActiveIndex((i) => Math.min(gallery.length - 1, i + 1))}
                      className="inline-grid h-10 w-10 cursor-pointer place-items-center border border-navy/25 text-navy transition-colors duration-150 hover:border-gold hover:bg-[#EFEBE3] disabled:cursor-default disabled:opacity-35"
                    >
                      <ArrowRightIcon />
                    </button>
                  </div>
                </div>
              </div>

              <ul
                id="galleryThumbs"
                role="list"
                aria-label="Select a photograph"
                className="grid grid-cols-4 gap-3"
              >
                {gallery.map((photo, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <li key={`${piece.id}-photo-${idx}`}>
                      <button
                        type="button"
                        aria-label={`View photograph ${idx + 1} of ${gallery.length}: ${photo.alt}`}
                        aria-current={isActive ? 'true' : undefined}
                        onClick={() => setActiveIndex(idx)}
                        className={`relative block aspect-square w-full cursor-pointer overflow-hidden border bg-raised transition-[border-color,opacity] duration-150 ease-showroom ${
                          isActive
                            ? 'border-rose opacity-100 outline-1 outline-offset-[-2px] outline-rose'
                            : 'border-hairline opacity-70 hover:border-gold hover:opacity-100'
                        }`}
                      >
                        <img
                          src={photo.thumb}
                          alt=""
                          width={400}
                          height={400}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="lg:sticky lg:top-[calc(var(--nav-h)+24px)]">
              <p className="mb-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
                <span>{piece.maison}</span>
                <span aria-hidden="true">·</span>
                <span>{piece.origin}</span>
              </p>

              <h1
                id={headingId}
                className="pl-1 font-script text-[clamp(3rem,2.2rem+2.4vw,4.5rem)] leading-[1.04] font-normal text-heading text-balance md:pl-0"
              >
                {piece.title}
              </h1>

              <div className="mt-4 grid max-w-[48ch] gap-3 text-[0.9375rem] leading-[1.65] text-ink-2">
                {piece.description.map((paragraph, i) => (
                  <p key={i} className={i === 0 ? 'editorial-dropcap' : undefined}>
                    {paragraph}
                  </p>
                ))}
              </div>

              <dl className="mt-6 border-t border-hairline">
                {specRows.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[112px_1fr] gap-3 border-b border-hairline py-3 text-sm md:grid-cols-[140px_1fr] md:gap-4"
                  >
                    <dt className="text-ink-3">{label}</dt>
                    <dd className="font-medium text-ink">{value}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 grid justify-items-stretch gap-3 md:justify-items-start">
                <button
                  type="button"
                  id="productInquire"
                  onClick={() => openInquiry(piece)}
                  className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center bg-btn px-6 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98] md:w-auto"
                >
                  {content.inquireLabel || 'Inquire about this piece'}
                </button>
                <p className="max-w-[42ch] text-xs text-ink-3">
                  {content.inquireNote ||
                    'Nothing is sold online. Your inquiry goes directly to our showroom with this piece attached.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section
          aria-labelledby="relatedTitle"
          className="border-t border-hairline bg-subtle py-20 md:py-24 lg:py-32"
        >
          <div className="mx-auto w-full max-w-[1304px] px-6 md:px-8">
            <div className="mb-8 flex flex-col items-start justify-between gap-4 md:mb-12 md:flex-row md:items-end md:gap-6">
              <h2
                id="relatedTitle"
                className="font-script text-[clamp(2.75rem,2rem+2.4vw,4rem)] leading-[1.08] font-normal text-heading text-balance"
              >
                {content.relatedTitle || 'More from the showroom'}
              </h2>
              <SmartLink
                href={content.relatedCtaHref || '/gallery'}
                className="group inline-flex min-h-11 items-center gap-2 font-medium text-heading underline decoration-gold decoration-[1px] underline-offset-[6px] transition-colors duration-150 ease-showroom hover:text-accent-ink hover:decoration-current"
              >
                {content.relatedCtaLabel || 'View full collection'}
                <ArrowRightIcon className="transition-transform duration-150 ease-showroom group-hover:translate-x-1" />
              </SmartLink>
            </div>

            <ul id="relatedGrid" role="list" className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
              {related.map((item) => (
                <li key={item.id} className="flex flex-col">
                  <SmartLink
                    href={`/product/${encodeURIComponent(item.slug)}`}
                    className="group flex h-full flex-col"
                  >
                    <div className="mb-4 border border-hairline bg-surface p-2 transition-colors duration-150 ease-showroom group-hover:border-gold">
                      <div className="aspect-[4/5] overflow-hidden bg-raised">
                        <img
                          src={item.image}
                          alt={item.fullName}
                          width={900}
                          height={1125}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    </div>
                    <h3 className="font-serif text-lg font-medium text-heading transition-colors duration-150 ease-showroom group-hover:text-accent-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-sm text-ink-2">
                      {item.maison} · {item.origin}
                    </p>
                  </SmartLink>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <dialog
        ref={lightboxRef}
        id="productLightbox"
        aria-label={`${piece.fullName} photograph lightbox`}
        onCancel={(e) => {
          e.preventDefault();
          closeLightbox();
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' && activeIndex < gallery.length - 1) {
            e.preventDefault();
            setActiveIndex(activeIndex + 1);
          } else if (e.key === 'ArrowLeft' && activeIndex > 0) {
            e.preventDefault();
            setActiveIndex(activeIndex - 1);
          }
        }}
        className="dialog-anim fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-[#141312]/96 p-0 text-[#FAF8F5] backdrop-blur-md"
      >
        <div className="flex h-full w-full flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-white/12 px-6 py-4 md:px-8">
            <div className="min-w-0">
              <p className="truncate font-serif text-base font-medium text-[#FAF8F5]">
                {piece.fullName}
              </p>
              <p className="text-xs text-[#C7C0B5]">
                Photograph {activeIndex + 1} of {gallery.length}
              </p>
            </div>
            <button
              ref={lightboxCloseRef}
              type="button"
              id="lightboxClose"
              aria-label="Close photograph lightbox"
              onClick={closeLightbox}
              className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 border border-white/20 px-4 text-sm font-medium text-[#FAF8F5] transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white"
            >
              <span>Close</span>
              <CloseIcon />
            </button>
          </div>

          <div
            className="relative flex min-h-0 flex-1 items-center justify-center px-4 py-6 md:px-16"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeLightbox();
            }}
          >
            <button
              type="button"
              id="lightboxPrev"
              aria-label="Previous photograph"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="absolute left-3 z-10 inline-grid h-12 w-12 cursor-pointer place-items-center border border-white/25 bg-[#141312]/80 text-[#FAF8F5] transition-colors duration-150 ease-showroom hover:border-gold hover:bg-navy disabled:cursor-default disabled:opacity-30 md:left-6"
            >
              <ArrowLeftIcon />
            </button>

            <figure className="flex max-h-full max-w-full flex-col items-center justify-center gap-3">
              <img
                id="lightboxImg"
                src={activePhoto.src}
                alt={activePhoto.alt}
                className="max-h-[calc(100dvh-210px)] max-w-full border border-white/12 object-contain"
              />
              <figcaption className="max-w-[60ch] text-center text-xs text-[#C7C0B5]">
                {activePhoto.alt}
              </figcaption>
            </figure>

            <button
              type="button"
              id="lightboxNext"
              aria-label="Next photograph"
              disabled={activeIndex === gallery.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(gallery.length - 1, i + 1))}
              className="absolute right-3 z-10 inline-grid h-12 w-12 cursor-pointer place-items-center border border-white/25 bg-[#141312]/80 text-[#FAF8F5] transition-colors duration-150 ease-showroom hover:border-gold hover:bg-navy disabled:cursor-default disabled:opacity-30 md:right-6"
            >
              <ArrowRightIcon />
            </button>
          </div>

          <div className="border-t border-white/12 px-6 py-4 md:px-8">
            <ul
              role="list"
              aria-label="Select a photograph"
              className="mx-auto flex max-w-md items-center justify-center gap-3"
            >
              {gallery.map((photo, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <li key={`lightbox-thumb-${idx}`}>
                    <button
                      type="button"
                      aria-label={`View photograph ${idx + 1} of ${gallery.length}`}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => setActiveIndex(idx)}
                      className={`block h-14 w-14 cursor-pointer overflow-hidden border transition-[border-color,opacity] duration-150 ease-showroom ${
                        isActive
                          ? 'border-rose opacity-100 outline-1 outline-offset-[-2px] outline-rose'
                          : 'border-white/20 opacity-60 hover:border-gold hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photo.thumb}
                        alt=""
                        width={120}
                        height={120}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </dialog>
    </>
  );
};
