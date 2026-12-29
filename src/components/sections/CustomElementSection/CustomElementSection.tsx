import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { usePageDynamicData } from '../../../context/PageDynamicDataContext';
import { useShowroom } from '../../../context/ShowroomContext';
import { useProductsQuery } from '../../../hooks/useProductsQuery';
import type { CatalogSortKey, ProductRecord } from '../../../types/catalog';
import type { CustomElementContent, CustomElementSettings } from '../../../types/cms';
import { renderCustomElementTemplate } from '../../../utils/customTemplateEngine';
import { buildProductsGraphqlRequest } from '../../../utils/graphqlVariables';
import {
  isAdminPreviewPath,
  readQueryVariablesFromUrl,
  resolveQueryVariableNames,
} from '../../../utils/queryVariables';
import { catalogService } from '../../../services/catalog/catalogService';
import { trackLeadGenerated } from '../../../services/analytics/tracker';
import { scrollToSectionOrNavigate } from '../../../utils/actionNavigation';
import { PaginationBar } from '../../common/PaginationBar';
import type { SectionComponentProps } from '../HeroSection/HeroSection';

interface CustomElementSectionProps
  extends SectionComponentProps<CustomElementContent, CustomElementSettings> {
  /** Extra blueprint content variables exposed to `{{field}}` tokens when overriding a blueprint's HTML. */
  extraVars?: Record<string, unknown>;
}

/**
 * Full Custom CMS Element renderer.
 * Supports 3 data source modes:
 * - 'none': standalone custom HTML + scoped CSS
 * - 'collection': pulls catalog listings dynamically/manually with optional filters, sort, pagination & URL query variables
 * - 'single_product': pulls a specific handbag listing (fixed or dynamically resolved from URL query variable / route slug)
 * Also supports delegated interactive `<form data-cms-form>` submissions via `catalogService`.
 */
export const CustomElementSection: React.FC<CustomElementSectionProps> = ({
  instanceId,
  content,
  settings,
  extraVars,
}) => {
  const { ssrProducts, openInquiry, openModal } = useShowroom();
  const pageDynamic = usePageDynamicData();
  const location = useLocation();
  const navigate = useNavigate();
  const { slug: routeSlug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const inAdminPreview = isAdminPreviewPath(location.pathname);
  const mode = settings?.dataSourceMode ?? 'none';
  const dataSource = settings?.dataSource;
  const singleSource = settings?.singleProductSource;

  /* Query Variables resolution */
  const qvNames = useMemo(
    () => resolveQueryVariableNames(dataSource?.queryVariables, false),
    [dataSource?.queryVariables]
  );
  const urlQuery = useMemo(
    () => (inAdminPreview ? {} : readQueryVariablesFromUrl(searchParams, qvNames)),
    [inAdminPreview, searchParams, qvNames]
  );

  const canSyncUrl = qvNames.enabled && qvNames.syncToUrl && !inAdminPreview;

  /* Interactive collection state (for optional filters/sort/pagination) */
  const [localMaison, setLocalMaison] = useState<string | null>(null);
  const [localSort, setLocalSort] = useState<CatalogSortKey | null>(null);
  const [localPage, setLocalPage] = useState<number>(1);

  const maison =
    (canSyncUrl ? urlQuery.maison : localMaison) ||
    urlQuery.maison ||
    dataSource?.maison ||
    'all';
  const silhouette = urlQuery.silhouette || dataSource?.silhouette || 'all';
  const hardware = urlQuery.hardware || dataSource?.hardware || 'all';
  const search = urlQuery.search ?? dataSource?.search ?? '';
  const sort: CatalogSortKey =
    (canSyncUrl ? urlQuery.sort : localSort) ||
    urlQuery.sort ||
    dataSource?.sort ||
    'curated';

  const isManual =
    dataSource?.selectionMode === 'manual' && (dataSource.selectedIds?.length ?? 0) > 0;

  /* Full catalog lookup (needed for collection filter chips & single_product lookup) */
  const { items: allCatalog } = useProductsQuery(
    { sort: 'curated' },
    ssrProducts
  );

  /* Collection query */
  const collectionFilters = useMemo(
    () => ({
      maison: mode === 'collection' ? maison : undefined,
      silhouette: mode === 'collection' ? silhouette : undefined,
      hardware: mode === 'collection' ? hardware : undefined,
      search: mode === 'collection' ? search : undefined,
      featuredOnly:
        mode === 'collection' && !isManual
          ? (urlQuery.featuredOnly ?? dataSource?.featuredOnly)
          : undefined,
      selectedIds: mode === 'collection' && isManual ? dataSource?.selectedIds : undefined,
      sort: mode === 'collection' ? sort : ('curated' as const),
      limit: mode === 'collection' ? (urlQuery.limit ?? dataSource?.limit) : undefined,
    }),
    [
      mode,
      maison,
      silhouette,
      hardware,
      search,
      isManual,
      urlQuery.featuredOnly,
      urlQuery.limit,
      dataSource?.featuredOnly,
      dataSource?.selectedIds,
      dataSource?.limit,
      sort,
    ]
  );

  const collectionGraphql = useMemo(
    () =>
      mode === 'collection'
        ? (buildProductsGraphqlRequest(
            dataSource,
            {
              routeSlug: pageDynamic.slugParam,
              searchParams: inAdminPreview ? null : searchParams,
              includePaginationVars: false,
              filters: collectionFilters,
            },
            false
          ) ?? undefined)
        : undefined,
    [mode, dataSource, pageDynamic.slugParam, inAdminPreview, searchParams, collectionFilters]
  );

  const { items: collectionItems } = useProductsQuery(
    { ...collectionFilters, graphql: collectionGraphql },
    ssrProducts
  );

  /* Pagination calculation for collection mode */
  const enablePagination =
    mode === 'collection' && (settings?.enablePagination ?? dataSource?.enablePagination ?? false);
  const pageSize = Math.max(
    1,
    Number(settings?.pageSize ?? dataSource?.pageSize ?? 6) || 6
  );
  const totalPages = enablePagination
    ? Math.max(1, Math.ceil(collectionItems.length / pageSize))
    : 1;
  const requestedPage = canSyncUrl ? (urlQuery.page ?? localPage) : localPage;
  const currentPage = Math.min(Math.max(1, requestedPage), totalPages);

  useEffect(() => {
    if (localPage > totalPages) setLocalPage(1);
  }, [localPage, totalPages]);

  const paginatedItems = useMemo(() => {
    if (!enablePagination) return collectionItems;
    const start = (currentPage - 1) * pageSize;
    return collectionItems.slice(start, start + pageSize);
  }, [enablePagination, collectionItems, currentPage, pageSize]);

  /* Single Product lookup */
  const resolvedSingleProduct: ProductRecord | null = useMemo(() => {
    if (mode !== 'single_product') return null;

    if (singleSource?.lookupMode === 'query_or_route' || (pageDynamic.isDynamicPage && !singleSource?.productId)) {
      if (pageDynamic.product) return pageDynamic.product;
      const paramKey = (singleSource?.queryParam || 'piece').trim();
      const fromUrl = (
        pageDynamic.slugParam ||
        (!inAdminPreview && paramKey ? searchParams.get(paramKey) : null) ||
        (!inAdminPreview ? routeSlug : null) ||
        ''
      )
        .trim()
        .toLowerCase();
      if (fromUrl && allCatalog.length > 0) {
        const matched = allCatalog.find(
          (p) => p.slug.toLowerCase() === fromUrl || p.id.toLowerCase() === fromUrl
        );
        if (matched) return matched;
      }
    }

    if (allCatalog.length === 0) return null;

    if (singleSource?.productId) {
      const byId = allCatalog.find((p) => p.id === singleSource.productId);
      if (byId) return byId;
    }
    if (singleSource?.productSlug) {
      const bySlug = allCatalog.find(
        (p) => p.slug.toLowerCase() === singleSource.productSlug?.toLowerCase()
      );
      if (bySlug) return bySlug;
    }
    return allCatalog[0] ?? null;
  }, [
    mode,
    allCatalog,
    singleSource,
    inAdminPreview,
    searchParams,
    routeSlug,
    pageDynamic.isDynamicPage,
    pageDynamic.product,
    pageDynamic.slugParam,
  ]);

  const [formNotice, setFormNotice] = useState<{ tone: 'success' | 'error' | 'info'; message: string } | null>(null);

  const html = useMemo(() => {
    const tpl = content?.htmlTemplate ?? '';
    if (mode === 'collection' && collectionItems.length === 0 && content?.emptyHtml) {
      return renderCustomElementTemplate(content.emptyHtml, {
        sectionTitle: content?.title,
        items: [],
        totalCount: 0,
        currentPage: 1,
        totalPages: 1,
        extraVars,
      });
    }
    return renderCustomElementTemplate(tpl, {
      sectionTitle: content?.title,
      items: mode === 'collection' ? paginatedItems : undefined,
      totalCount: mode === 'collection' ? collectionItems.length : undefined,
      currentPage,
      totalPages,
      product: mode === 'single_product' ? resolvedSingleProduct : undefined,
      extraVars,
    });
  }, [
    content,
    mode,
    collectionItems.length,
    paginatedItems,
    currentPage,
    totalPages,
    resolvedSingleProduct,
    extraVars,
  ]);

  /* Wire delegated interactive `<form>` submission inside custom HTML templates */
  const handleContainerSubmit = (e: React.FormEvent<HTMLDivElement>) => {
    const form = (e.target as HTMLElement | null)?.closest('form');
    if (!form) return;
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (inAdminPreview) {
      setFormNotice({
        tone: 'info',
        message: 'Form preview validated — live submissions send emails on the published site.',
      });
      return;
    }
    const fd = new FormData(form);
    const name = String(fd.get('name') ?? fd.get('fullName') ?? 'Website Visitor').trim() || 'Website Visitor';
    const email = String(fd.get('email') ?? '').trim();
    if (!email) {
      setFormNotice({ tone: 'error', message: 'Please enter a valid email address.' });
      return;
    }
    const extras: string[] = [];
    fd.forEach((val, key) => {
      if (key === 'name' || key === 'fullName' || key === 'email') return;
      const str = String(val ?? '').trim();
      if (str) extras.push(`${key}: ${str}`);
    });
    const successMsg =
      form.getAttribute('data-cms-form-success')?.trim() ||
      'Thank you — we received your message and will reply by email shortly.';

    void catalogService
      .submitInquiry({
        pieceId: resolvedSingleProduct?.id,
        pieceSlug: resolvedSingleProduct?.slug,
        pieceName: resolvedSingleProduct?.fullName,
        name,
        email,
        message: extras.join('\n') || 'Custom HTML form submission',
      })
      .then((res) => {
        trackLeadGenerated({
          referenceId: res.referenceId,
          product: resolvedSingleProduct,
          leadSource: 'custom_form',
        });
        setFormNotice({
          tone: 'success',
          message: `${successMsg} (Ref: ${res.referenceId})`,
        });
        form.reset();
      })
      .catch(() => {
        setFormNotice({
          tone: 'error',
          message: 'Sorry, we could not send your message. Please try again.',
        });
      });
  };

  /* Wire delegated interactive triggers (`data-cms-modal`, `data-cms-scroll`, `data-cms-inquire` & internal links) */
  const handleContainerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const modalBtn = target.closest<HTMLElement>('[data-cms-modal]');
    if (modalBtn) {
      e.preventDefault();
      const id = modalBtn.getAttribute('data-cms-modal') || '';
      if (!inAdminPreview && id) openModal(id);
      return;
    }

    const scrollBtn = target.closest<HTMLElement>('[data-cms-scroll]');
    if (scrollBtn) {
      e.preventDefault();
      const sectionId = scrollBtn.getAttribute('data-cms-scroll') || '';
      if (!inAdminPreview && sectionId) {
        scrollToSectionOrNavigate(
          sectionId,
          undefined,
          e.currentTarget.ownerDocument ?? document,
          navigate,
          location.pathname
        );
      }
      return;
    }

    const inquireBtn = target.closest<HTMLElement>('[data-cms-inquire]');
    if (inquireBtn) {
      e.preventDefault();
      if (inAdminPreview) return;
      const productId = inquireBtn.getAttribute('data-cms-inquire');
      if (productId && productId !== 'general') {
        const found =
          allCatalog.find((p) => p.id === productId || p.slug === productId) ??
          resolvedSingleProduct ??
          undefined;
        openInquiry(found);
      } else {
        openInquiry(resolvedSingleProduct ?? undefined);
      }
      return;
    }

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (link) {
      const href = link.getAttribute('href') || '';
      if (inAdminPreview) {
        e.preventDefault();
        return;
      }
      if (href.startsWith('/') && !href.startsWith('//')) {
        e.preventDefault();
        navigate(href);
      }
    }
  };

  const writeUrlUpdates = (updates: Record<string, string | null>) => {
    if (!canSyncUrl) return;
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!k) return;
      if (v === null || v === '' || v === 'all') next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next, { replace: true });
  };

  const handlePageChange = (nextPage: number) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages);
    setLocalPage(clamped);
    if (qvNames.page) {
      writeUrlUpdates({ [qvNames.page]: clamped <= 1 ? null : String(clamped) });
    }
    if (!inAdminPreview && rootRef.current && typeof window !== 'undefined') {
      const top = rootRef.current.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    }
  };

  const maisonOptions = useMemo(() => {
    const map = new Map<string, string>();
    allCatalog.forEach((p) => {
      if (!map.has(p.maisonKey)) map.set(p.maisonKey, p.maison);
    });
    return Array.from(map.entries());
  }, [allCatalog]);

  const showControls =
    mode === 'collection' && (Boolean(settings?.enableFilters) || Boolean(settings?.enableSort));

  return (
    <div
      ref={rootRef}
      id={settings?.anchorId || undefined}
      data-custom-element={instanceId}
      className="pt-custom"
    >
      {showControls && (
        <div className="pt-custom-controls mx-auto flex w-full max-w-[1304px] flex-wrap items-center justify-between gap-4 px-6 pt-8 md:px-8">
          {settings?.enableFilters && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setLocalMaison('all');
                  setLocalPage(1);
                  writeUrlUpdates({
                    ...(qvNames.maison ? { [qvNames.maison]: null } : {}),
                    ...(qvNames.page ? { [qvNames.page]: null } : {}),
                  });
                }}
                className={`pt-filter-chip min-h-10 cursor-pointer border px-3.5 text-xs font-medium ${
                  maison === 'all'
                    ? 'border-btn bg-btn text-btn-ink'
                    : 'border-control bg-transparent text-ink hover:border-gold'
                }`}
              >
                All brands
              </button>
              {maisonOptions.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setLocalMaison(key);
                    setLocalPage(1);
                    writeUrlUpdates({
                      ...(qvNames.maison ? { [qvNames.maison]: key } : {}),
                      ...(qvNames.page ? { [qvNames.page]: null } : {}),
                    });
                  }}
                  className={`pt-filter-chip min-h-10 cursor-pointer border px-3.5 text-xs font-medium ${
                    maison === key
                      ? 'border-btn bg-btn text-btn-ink'
                      : 'border-control bg-transparent text-ink hover:border-gold'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {settings?.enableSort && (
            <select
              aria-label="Sort listings"
              value={sort}
              onChange={(e) => {
                const val = e.target.value as CatalogSortKey;
                setLocalSort(val);
                setLocalPage(1);
                writeUrlUpdates({
                  ...(qvNames.sort ? { [qvNames.sort]: val === 'curated' ? null : val } : {}),
                  ...(qvNames.page ? { [qvNames.page]: null } : {}),
                });
              }}
              className="pt-select h-10 cursor-pointer border border-control bg-surface px-3 text-xs text-ink focus:border-rose focus:outline-none"
            >
              <option value="curated">Featured first</option>
              <option value="year-desc">Newest first</option>
              <option value="year-asc">Oldest first</option>
              <option value="maison-asc">Brand (A–Z)</option>
              <option value="title-asc">Name (A–Z)</option>
            </select>
          )}
        </div>
      )}

      <div
        className="pt-custom-html"
        onClick={handleContainerClick}
        onSubmit={handleContainerSubmit}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {formNotice && (
        <div
          role="status"
          className={`mx-auto mb-8 max-w-[680px] border px-4 py-3 font-sans text-xs ${
            formNotice.tone === 'success'
              ? 'border-[#16A34A]/40 bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80]'
              : formNotice.tone === 'error'
                ? 'border-error/40 bg-error/10 text-error'
                : 'border-gold/50 bg-subtle text-ink-2'
          }`}
        >
          {formNotice.message}
        </div>
      )}

      {enablePagination && totalPages > 1 && (
        <div className="mx-auto w-full max-w-[1304px] px-6 pb-12 md:px-8">
          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={collectionItems.length}
            pageSize={pageSize}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </div>
  );
};
