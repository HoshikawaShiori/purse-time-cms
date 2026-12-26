import React, { useEffect, useState } from 'react';
import { Database, FileCode2, Layers, Package } from 'lucide-react';
import type { ProductRecord } from '../../types/catalog';
import type {
  CustomElementDataSourceMode,
  ProductDataSourceConfig,
  SingleProductDataSourceConfig,
} from '../../types/cms';
import {
  CUSTOM_ELEMENT_STARTERS,
  TEMPLATE_TOKENS,
  type CustomElementStarter,
} from '../../utils/customTemplateEngine';
import { sanitizeGraphqlVarName } from '../../utils/graphqlVariables';
import { adminApiProvider } from '../providers/adminApiProvider';
import { CustomCssEditor } from './CustomCssEditor';
import { ProductQueryBuilder } from './ProductQueryBuilder';

interface CustomElementInspectorProps {
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  onChangeContent: (next: Record<string, unknown>) => void;
  onChangeSettings: (next: Record<string, unknown>) => void;
  /** Render the Custom CSS editor inside this inspector (set false if parent renders it separately) */
  includeCssEditor?: boolean;
}

const MODE_OPTIONS: Array<{
  mode: CustomElementDataSourceMode;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    mode: 'none',
    label: 'Static (No Data)',
    desc: 'Standalone custom HTML & CSS block',
    icon: FileCode2,
  },
  {
    mode: 'collection',
    label: 'Pull Listings',
    desc: 'Custom gallery or list from catalog',
    icon: Layers,
  },
  {
    mode: 'single_product',
    label: 'Specific Listing',
    desc: 'Pull info from one handbag piece',
    icon: Package,
  },
];

/**
 * Full Custom Element editor controls:
 * - Data Source switcher (Static | Pull Listings Collection | Pull Specific Listing)
 * - Starter blueprint picker matching the active Data Source
 * - ProductQueryBuilder (with Pagination + URL Query Variables) for collection mode
 * - Specific Listing / URL Query Variable picker for single-listing mode
 * - Custom HTML Template editor with one-click data token chips
 * - Optional scoped Custom CSS override editor
 */
export const CustomElementInspector: React.FC<CustomElementInspectorProps> = ({
  content,
  settings,
  onChangeContent,
  onChangeSettings,
  includeCssEditor = true,
}) => {
  const [catalog, setCatalog] = useState<ProductRecord[]>([]);
  const [productSearch, setProductSearch] = useState('');

  useEffect(() => {
    void adminApiProvider.listProducts().then(setCatalog);
  }, []);

  const mode = (settings.dataSourceMode as CustomElementDataSourceMode | undefined) ?? 'none';
  const title = typeof content.title === 'string' ? content.title : '';
  const htmlTemplate = typeof content.htmlTemplate === 'string' ? content.htmlTemplate : '';
  const emptyHtml = typeof content.emptyHtml === 'string' ? content.emptyHtml : '';
  const customCss = typeof settings.customCss === 'string' ? settings.customCss : '';

  const singleSource: SingleProductDataSourceConfig = (settings.singleProductSource as
    | SingleProductDataSourceConfig
    | undefined) ?? {
    entity: 'product',
    lookupMode: 'specific',
    productId: catalog[0]?.id,
    productSlug: catalog[0]?.slug,
    queryParam: 'piece',
  };

  const applyStarter = (starter: CustomElementStarter) => {
    onChangeContent({
      ...content,
      title: title || starter.title,
      htmlTemplate: starter.htmlTemplate,
      emptyHtml: emptyHtml || '<p class="custom-empty">No matching listings found.</p>',
    });
    const nextSettings: Record<string, unknown> = {
      ...settings,
      dataSourceMode: starter.mode,
      customCss: starter.customCss,
    };
    if (starter.mode === 'collection' && !settings.dataSource) {
      nextSettings.dataSource = {
        entity: 'products',
        selectionMode: 'dynamic',
        sort: 'curated',
        enablePagination: true,
        pageSize: 6,
        queryVariables: {
          enabled: true,
          syncToUrl: true,
          maisonParam: 'maison',
          silhouetteParam: 'silhouette',
          hardwareParam: 'hardware',
          sortParam: 'sort',
          searchParam: 'q',
          pageParam: 'page',
          limitParam: 'limit',
          featuredParam: 'priority',
        },
      } satisfies ProductDataSourceConfig;
      nextSettings.enablePagination = true;
      nextSettings.pageSize = 6;
    }
    if (starter.mode === 'single_product' && !settings.singleProductSource) {
      nextSettings.singleProductSource = {
        entity: 'product',
        lookupMode: 'specific',
        productId: catalog[0]?.id,
        productSlug: catalog[0]?.slug,
        queryParam: 'piece',
      } satisfies SingleProductDataSourceConfig;
    }
    onChangeSettings(nextSettings);
  };

  const handleModeChange = (nextMode: CustomElementDataSourceMode) => {
    const starterForMode = CUSTOM_ELEMENT_STARTERS.find((s) => s.mode === nextMode);
    const shouldReplaceTemplate =
      !htmlTemplate.trim() ||
      CUSTOM_ELEMENT_STARTERS.some((s) => s.htmlTemplate.trim() === htmlTemplate.trim());

    if (shouldReplaceTemplate && starterForMode) {
      applyStarter(starterForMode);
      return;
    }

    const nextSettings: Record<string, unknown> = {
      ...settings,
      dataSourceMode: nextMode,
    };
    if (nextMode === 'collection' && !settings.dataSource) {
      nextSettings.dataSource = {
        entity: 'products',
        selectionMode: 'dynamic',
        sort: 'curated',
        enablePagination: true,
        pageSize: 6,
      } satisfies ProductDataSourceConfig;
      nextSettings.enablePagination = true;
      nextSettings.pageSize = 6;
    }
    if (nextMode === 'single_product' && !settings.singleProductSource) {
      nextSettings.singleProductSource = {
        entity: 'product',
        lookupMode: 'specific',
        productId: catalog[0]?.id,
        productSlug: catalog[0]?.slug,
        queryParam: 'piece',
      } satisfies SingleProductDataSourceConfig;
    }
    onChangeSettings(nextSettings);
  };

  const insertToken = (token: string) => {
    const next = htmlTemplate ? `${htmlTemplate}\n${token}` : token;
    onChangeContent({ ...content, htmlTemplate: next });
  };

  const startersForMode = CUSTOM_ELEMENT_STARTERS.filter((s) => s.mode === mode);
  const tokens = TEMPLATE_TOKENS[mode];

  return (
    <div className="grid min-w-0 gap-4">
      {/* 1. Data Source Choice */}
      <div className="grid min-w-0 gap-2">
        <div className="flex items-center gap-1.5">
          <Database className="h-3.5 w-3.5 text-gold-ink" />
          <span className="text-xs font-semibold text-heading">Data Source</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {MODE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => handleModeChange(opt.mode)}
                className={`flex min-w-[130px] flex-1 cursor-pointer flex-col items-start border p-2.5 text-left transition-colors ${
                  active
                    ? 'border-[#B53555] bg-[#122A55] text-white'
                    : 'border-hairline bg-surface text-heading hover:border-gold'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </span>
                <span
                  className={`mt-1 text-[10px] leading-snug ${
                    active ? 'text-[#D4DCE8]' : 'text-ink-3'
                  }`}
                >
                  {opt.desc}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick Starters */}
      {startersForMode.length > 0 && (
        <div className="grid gap-1.5">
          <span className="text-[11px] font-medium text-ink-3">Quick Starter Templates</span>
          <div className="flex flex-wrap gap-1.5">
            {startersForMode.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => applyStarter(st)}
                className="cursor-pointer border border-control bg-surface px-2.5 py-1 text-[11px] font-medium text-heading hover:border-rose"
              >
                Load: {st.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. Collection Data Source Controls */}
      {mode === 'collection' && (
        <div className="grid gap-3">
          <ProductQueryBuilder
            value={settings.dataSource as ProductDataSourceConfig | undefined}
            showPagination
            defaultQueryVarsEnabled={false}
            onChange={(nextDs) =>
              onChangeSettings({
                ...settings,
                dataSource: nextDs,
                enablePagination: nextDs.enablePagination ?? settings.enablePagination,
                pageSize: nextDs.pageSize ?? settings.pageSize,
              })
            }
          />
          <div className="flex flex-wrap gap-3 border border-hairline bg-subtle p-2.5">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-heading">
              <input
                type="checkbox"
                checked={Boolean(settings.enableFilters)}
                onChange={(e) =>
                  onChangeSettings({ ...settings, enableFilters: e.target.checked })
                }
                className="h-3.5 w-3.5 accent-[#B53555]"
              />
              <span>Show brand filter bar</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-heading">
              <input
                type="checkbox"
                checked={Boolean(settings.enableSort)}
                onChange={(e) => onChangeSettings({ ...settings, enableSort: e.target.checked })}
                className="h-3.5 w-3.5 accent-[#B53555]"
              />
              <span>Show sort dropdown</span>
            </label>
          </div>
        </div>
      )}

      {/* 3. Specific Listing Data Source Controls */}
      {mode === 'single_product' && (
        <div className="grid gap-3 border border-hairline bg-subtle p-3.5">
          <div>
            <p className="text-xs font-semibold text-heading">Connected Single Listing</p>
            <p className="mt-0.5 text-[11px] text-ink-3">
              Connect this section to one specific handbag, or let a URL query parameter pick it automatically.
            </p>
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() =>
                onChangeSettings({
                  ...settings,
                  singleProductSource: { ...singleSource, lookupMode: 'specific' },
                })
              }
              className={`min-w-[120px] flex-1 cursor-pointer border px-2 py-1.5 text-center text-[11px] font-medium ${
                singleSource.lookupMode === 'specific'
                  ? 'border-[#122A55] bg-[#122A55] text-white'
                  : 'border-hairline bg-surface text-ink-2 hover:border-gold'
              }`}
            >
              Fixed Specific Listing
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeSettings({
                  ...settings,
                  singleProductSource: {
                    ...singleSource,
                    lookupMode: 'query_or_route',
                    queryParam: singleSource.queryParam || 'piece',
                  },
                })
              }
              className={`min-w-[120px] flex-1 cursor-pointer border px-2 py-1.5 text-center text-[11px] font-medium ${
                singleSource.lookupMode === 'query_or_route'
                  ? 'border-[#122A55] bg-[#122A55] text-white'
                  : 'border-hairline bg-surface text-ink-2 hover:border-gold'
              }`}
            >
              From Page :slug / GraphQL $slug
            </button>
          </div>

          {singleSource.lookupMode === 'query_or_route' && (
            <div className="grid grid-cols-2 gap-2">
              <div className="grid min-w-0 gap-1">
                <label className="text-[10px] font-medium text-ink-2">
                  GraphQL Operation
                </label>
                <input
                  type="text"
                  value={singleSource.graphqlOperationName ?? 'GetProductBySlug'}
                  onChange={(e) =>
                    onChangeSettings({
                      ...settings,
                      singleProductSource: {
                        ...singleSource,
                        graphqlOperationName: sanitizeGraphqlVarName(e.target.value),
                      },
                    })
                  }
                  placeholder="GetProductBySlug"
                  className="h-8 w-full min-w-0 border border-control bg-surface px-2 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                />
              </div>
              <div className="grid min-w-0 gap-1">
                <label className="text-[10px] font-medium text-ink-2">
                  GraphQL Variable
                </label>
                <div className="flex w-full min-w-0 items-center">
                  <span className="inline-flex h-8 shrink-0 items-center border border-r-0 border-control bg-subtle px-1.5 font-mono text-[11px] text-ink-3">
                    $
                  </span>
                  <input
                    type="text"
                    value={singleSource.graphqlSlugVar ?? 'slug'}
                    onChange={(e) =>
                      onChangeSettings({
                        ...settings,
                        singleProductSource: {
                          ...singleSource,
                          graphqlSlugVar: sanitizeGraphqlVarName(e.target.value),
                        },
                      })
                    }
                    placeholder="slug"
                    className="h-8 w-full min-w-0 flex-1 border border-control bg-surface px-1.5 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-1.5">
            <label className="text-[11px] font-medium text-ink-2">
              {singleSource.lookupMode === 'query_or_route'
                ? 'Fallback Listing'
                : 'Select Listing'}
            </label>
            <input
              type="search"
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              placeholder="Search catalog pieces…"
              className="h-8 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
            />
            <div className="max-h-44 space-y-1 overflow-y-auto border border-hairline bg-surface p-1.5">
              {catalog
                .filter((p) =>
                  `${p.fullName} ${p.maison} ${p.year}`
                    .toLowerCase()
                    .includes(productSearch.trim().toLowerCase())
                )
                .map((p) => {
                  const selected =
                    singleSource.productId === p.id ||
                    (!singleSource.productId && catalog[0]?.id === p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          singleProductSource: {
                            ...singleSource,
                            productId: p.id,
                            productSlug: p.slug,
                          },
                        })
                      }
                      className={`flex w-full cursor-pointer items-center gap-2.5 px-2 py-1.5 text-left text-xs transition-colors ${
                        selected
                          ? 'bg-[#122A55] font-medium text-white'
                          : 'text-ink-2 hover:bg-subtle hover:text-heading'
                      }`}
                    >
                      <img src={p.image} alt="" className="h-8 w-7 shrink-0 object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate">{p.fullName}</p>
                        <p
                          className={`truncate text-[10px] ${
                            selected ? 'text-[#D4DCE8]' : 'text-ink-3'
                          }`}
                        >
                          {p.maison} · {p.year} · {p.material}
                        </p>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* 4. Section Title */}
      <div className="grid gap-1.5">
        <label className="text-xs font-medium text-heading">
          Section Title (<code className="font-mono text-[11px]">{'{{sectionTitle}}'}</code>)
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => onChangeContent({ ...content, title: e.target.value })}
          placeholder="e.g. Featured Top Handles"
          className="h-9 border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
        />
      </div>

      {/* 5. Custom HTML Template + Clickable Field Tokens */}
      <div className="grid gap-2">
        <label className="text-xs font-semibold text-heading">Custom HTML Template</label>
        <div className="flex flex-wrap gap-1">
          {tokens.map((t) => (
            <button
              key={t.label}
              type="button"
              onClick={() => insertToken(t.token)}
              title={`Insert ${t.token}`}
              className="cursor-pointer border border-hairline bg-subtle px-2 py-0.5 font-mono text-[10px] text-ink-2 hover:border-gold hover:text-heading"
            >
              + {t.label}
            </button>
          ))}
        </div>
        <textarea
          rows={9}
          spellCheck={false}
          value={htmlTemplate}
          onChange={(e) => onChangeContent({ ...content, htmlTemplate: e.target.value })}
          placeholder="<section>...</section>"
          className="w-full resize-y border border-control bg-[#1A1918] p-2.5 font-mono text-[11px] leading-relaxed text-[#F2EDE4] focus:border-rose focus:outline-none"
        />
      </div>

      {/* 6. Custom CSS Override */}
      {includeCssEditor && (
        <CustomCssEditor
          componentKey="custom_element"
          value={customCss}
          onChange={(css) => onChangeSettings({ ...settings, customCss: css })}
        />
      )}
    </div>
  );
};
