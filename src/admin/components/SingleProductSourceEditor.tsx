import React, { useEffect, useMemo, useState } from 'react';
import { Braces, Check, ChevronDown, ChevronRight, Copy, Database, Link2, Package, Search } from 'lucide-react';
import type { ProductRecord } from '../../types/catalog';
import type { SingleProductDataSourceConfig } from '../../types/cms';
import {
  buildSingleProductGraphqlRequest,
  sanitizeGraphqlVarName,
} from '../../utils/graphqlVariables';
import { adminApiProvider } from '../providers/adminApiProvider';

interface SingleProductSourceEditorProps {
  title?: string;
  value?: SingleProductDataSourceConfig;
  legacyProductId?: string;
  /** True when the page currently being edited is a dynamic `:slug` page (e.g. `/testpage/:slug`). */
  pageIsDynamic?: boolean;
  pageSlugPattern?: string;
  onChange: (next: SingleProductDataSourceConfig) => void;
}

/**
 * Visual, searchable handbag selector for single-product elements (e.g. Single Bag Spotlight):
 * - Choose a Specific Bag (live search by brand, title, material, year, or slug with thumbnails)
 * - Pull Dynamically from Page / URL `:slug` (with configurable fallback handbag for previews)
 */
export const SingleProductSourceEditor: React.FC<SingleProductSourceEditorProps> = ({
  title = 'Featured Handbag Source',
  value,
  legacyProductId,
  pageIsDynamic = false,
  pageSlugPattern,
  onChange,
}) => {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [search, setSearch] = useState('');
  const [showGraphql, setShowGraphql] = useState(false);
  const [copiedGql, setCopiedGql] = useState(false);

  useEffect(() => {
    let active = true;
    void adminApiProvider
      .listProducts()
      .then((list) => {
        if (active) setProducts(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const lookupMode =
    value?.lookupMode ?? (pageIsDynamic && !legacyProductId && !value?.productId ? 'query_or_route' : 'specific');
  const selectedId = value?.productId || legacyProductId || products[0]?.id || '';
  const queryParam = value?.queryParam ?? 'piece';

  const selectedProduct = useMemo(
    () =>
      products.find((p) => p.id === selectedId) ??
      (value?.productSlug ? products.find((p) => p.slug === value.productSlug) : undefined) ??
      products[0] ??
      null,
    [products, selectedId, value?.productSlug]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      `${p.fullName} ${p.maison} ${p.title} ${p.year} ${p.material} ${p.slug}`
        .toLowerCase()
        .includes(q)
    );
  }, [products, search]);

  const setMode = (nextMode: 'specific' | 'query_or_route') => {
    onChange({
      ...value,
      entity: 'product',
      lookupMode: nextMode,
      productId: selectedProduct?.id ?? selectedId,
      productSlug: selectedProduct?.slug ?? value?.productSlug,
      queryParam,
    });
  };

  const pickProduct = (prod: ProductRecord) => {
    onChange({
      ...value,
      entity: 'product',
      lookupMode,
      productId: prod.id,
      productSlug: prod.slug,
      queryParam,
    });
  };

  const gqlPreview = useMemo(
    () =>
      buildSingleProductGraphqlRequest(
        {
          ...value,
          entity: 'product',
          lookupMode,
          productId: selectedProduct?.id ?? selectedId,
          productSlug: selectedProduct?.slug ?? value?.productSlug,
        },
        selectedProduct?.slug
      ),
    [value, lookupMode, selectedProduct?.id, selectedProduct?.slug, selectedId]
  );

  return (
    <div className="grid min-w-0 gap-3 border border-hairline bg-subtle p-3.5">
      <div className="flex items-center gap-1.5">
        <Database className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
        <span className="font-sans text-xs font-semibold text-heading">{title}</span>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-1 border border-hairline bg-surface p-0.5 text-[11px]">
        <button
          type="button"
          onClick={() => setMode('specific')}
          className={`inline-flex min-h-7 min-w-[115px] flex-1 cursor-pointer items-center justify-center gap-1 px-2 py-1 font-medium transition-colors ${
            lookupMode === 'specific' ? 'bg-[#122A55] text-white' : 'text-ink-2 hover:text-heading'
          }`}
        >
          <Package className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Choose Specific Bag</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('query_or_route')}
          className={`inline-flex min-h-7 min-w-[115px] flex-1 cursor-pointer items-center justify-center gap-1 px-2 py-1 font-medium transition-colors ${
            lookupMode === 'query_or_route'
              ? 'bg-[#122A55] text-white'
              : 'text-ink-2 hover:text-heading'
          }`}
        >
          <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Pull from URL :slug</span>
        </button>
      </div>

      {lookupMode === 'query_or_route' && (
        <div className="grid gap-2 border border-gold/40 bg-surface p-2.5 text-[11px] text-ink-2">
          <p className="leading-relaxed">
            {pageIsDynamic ? (
              <>
                Bound automatically to this dynamic page&apos;s URL slug (
                <code className="font-mono text-heading">{pageSlugPattern || '/:slug'}</code>).
              </>
            ) : (
              <>
                Pulls the bag from a dynamic page <code className="font-mono text-heading">:slug</code>{' '}
                or query parameter (e.g.{' '}
                <code className="font-mono text-heading">?{queryParam}=hermes-kelly-25-red-calfskin</code>
                ).
              </>
            )}
          </p>
          <div className="grid gap-1">
            <label className="text-[10px] font-medium text-heading">
              Optional Query Parameter Name
            </label>
            <input
              type="text"
              value={queryParam}
              onChange={(e) =>
                onChange({
                  entity: 'product',
                  lookupMode: 'query_or_route',
                  productId: selectedProduct?.id ?? selectedId,
                  productSlug: selectedProduct?.slug ?? value?.productSlug,
                  queryParam: e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''),
                })
              }
              placeholder="piece"
              className="h-7 border border-control bg-bg px-2 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Currently Selected / Fallback Summary */}
      <div className="grid gap-1.5">
        <span className="text-[11px] font-medium text-heading">
          {lookupMode === 'specific'
            ? 'Selected Handbag'
            : 'Fallback Handbag (when no :slug matches)'}
        </span>

        {selectedProduct && (
          <div className="flex items-center gap-2.5 border border-[#B53555]/50 bg-surface p-2">
            <img
              src={selectedProduct.image}
              alt={selectedProduct.fullName}
              className="h-11 w-10 shrink-0 border border-hairline object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-heading">
                {selectedProduct.fullName}
              </p>
              <p className="truncate font-mono text-[10px] text-ink-3">
                {selectedProduct.year} · /{selectedProduct.slug}
              </p>
            </div>
          </div>
        )}

        {/* Searchable Picker List */}
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            aria-label="Search handbags"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand, model, or slug…"
            className="h-8 w-full border border-control bg-surface pr-2.5 pl-8 text-xs text-ink focus:border-rose focus:outline-none"
          />
        </div>

        <div className="grid max-h-48 min-w-0 gap-1 overflow-x-hidden overflow-y-auto border border-hairline bg-surface p-1.5">
          {filteredProducts.length === 0 ? (
            <p className="py-3 text-center text-[11px] text-ink-3">No matching handbags found.</p>
          ) : (
            filteredProducts.map((prod) => {
              const isSelected = selectedProduct?.id === prod.id;
              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => pickProduct(prod)}
                  className={`flex w-full min-w-0 cursor-pointer items-center gap-2.5 border px-2 py-1.5 text-left transition-colors ${
                    isSelected
                      ? 'border-[#B53555] bg-[#B53555]/8 text-heading'
                      : 'border-transparent hover:border-hairline hover:bg-subtle'
                  }`}
                >
                  <img
                    src={prod.image}
                    alt={prod.fullName}
                    className="h-9 w-8 shrink-0 border border-hairline object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-heading">{prod.fullName}</p>
                    <p className="truncate text-[10px] text-ink-3">
                      {prod.maison} · {prod.year} · {prod.material}
                    </p>
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[#B53555]" />}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* GraphQL Query Variables */}
      <div className="min-w-0 border-t border-hairline pt-2.5">
        <button
          type="button"
          onClick={() => setShowGraphql((p) => !p)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading">
            <Braces className="h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden="true" />
            GraphQL Query Variables
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink-3">
            ${sanitizeGraphqlVarName(value?.graphqlSlugVar || 'slug') || 'slug'}
            {showGraphql ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        {showGraphql && (
          <div className="mt-2.5 grid min-w-0 gap-2.5 border border-hairline bg-surface p-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="grid min-w-0 gap-0.5">
                <label className="text-[10px] font-medium text-ink-3">Operation Name</label>
                <input
                  type="text"
                  value={value?.graphqlOperationName ?? 'GetProductBySlug'}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      entity: 'product',
                      lookupMode,
                      productId: selectedProduct?.id ?? selectedId,
                      productSlug: selectedProduct?.slug ?? value?.productSlug,
                      graphqlOperationName: sanitizeGraphqlVarName(e.target.value),
                    })
                  }
                  placeholder="GetProductBySlug"
                  className="h-7 w-full min-w-0 border border-control bg-bg px-2 font-mono text-[11px] text-ink"
                />
              </div>
              <div className="grid min-w-0 gap-0.5">
                <label className="text-[10px] font-medium text-ink-3">Slug Variable</label>
                <div className="flex w-full min-w-0 items-center">
                  <span className="inline-flex h-7 shrink-0 items-center border border-r-0 border-control bg-subtle px-1.5 font-mono text-[11px] text-ink-3">
                    $
                  </span>
                  <input
                    type="text"
                    value={value?.graphqlSlugVar ?? 'slug'}
                    onChange={(e) =>
                      onChange({
                        ...value,
                        entity: 'product',
                        lookupMode,
                        productId: selectedProduct?.id ?? selectedId,
                        productSlug: selectedProduct?.slug ?? value?.productSlug,
                        graphqlSlugVar: sanitizeGraphqlVarName(e.target.value),
                      })
                    }
                    placeholder="slug"
                    className="h-7 w-full min-w-0 flex-1 border border-control bg-bg px-1.5 font-mono text-[11px] text-ink"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-1 bg-[#1A1918] p-2 text-[#F2EDE4]">
              <div className="flex items-center justify-between border-b border-white/15 pb-1">
                <span className="font-mono text-[10px] text-[#DFB572]">
                  {gqlPreview.operationName} · variables
                </span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(
                      JSON.stringify(gqlPreview.variables, null, 2)
                    );
                    setCopiedGql(true);
                    setTimeout(() => setCopiedGql(false), 1600);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 border border-white/20 px-1.5 py-0.5 text-[10px] text-white/85 hover:border-[#DFB572]"
                >
                  {copiedGql ? <Check className="h-2.5 w-2.5 text-[#4ADE80]" /> : <Copy className="h-2.5 w-2.5" />}
                  {copiedGql ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="overflow-auto font-mono text-[10px] leading-relaxed whitespace-pre-wrap break-all">
                {JSON.stringify(gqlPreview.variables, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
