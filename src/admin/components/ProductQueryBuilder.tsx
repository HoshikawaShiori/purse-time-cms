import React, { useEffect, useMemo, useState } from 'react';
import { Braces, Check, ChevronDown, ChevronRight, Copy, Plus, Trash2 } from 'lucide-react';
import type { ProductRecord } from '../../types/catalog';
import type {
  CustomGraphqlVariable,
  GraphqlVariableSource,
  GraphqlVariableValueType,
  ProductDataSourceConfig,
  QueryVariablesConfig,
} from '../../types/cms';
import {
  buildProductsGraphqlRequest,
  parseRawGraphqlJson,
  sanitizeGraphqlVarName,
} from '../../utils/graphqlVariables';
import { adminApiProvider } from '../providers/adminApiProvider';

interface ProductQueryBuilderProps {
  value: ProductDataSourceConfig | undefined;
  onChange: (next: ProductDataSourceConfig) => void;
  /** Show pagination toggle & page size control (enabled by default for galleries & custom collections) */
  showPagination?: boolean;
  /** Default state of GraphQL Query Variables when undefined (true for catalog_gallery) */
  defaultQueryVarsEnabled?: boolean;
}

const DEFAULT_GRAPHQL_VARS: QueryVariablesConfig = {
  enabled: false,
  operationName: 'GetProducts',
  maisonVar: 'maison',
  silhouetteVar: 'silhouette',
  hardwareVar: 'hardware',
  sortVar: 'sort',
  searchVar: 'search',
  pageVar: 'page',
  pageSizeVar: 'pageSize',
  limitVar: 'limit',
  featuredVar: 'featuredOnly',
  idsVar: 'ids',
  syncToUrl: false,
  customVariables: [],
  rawVariablesJson: '',
};

const MAPPED_VAR_FIELDS: Array<{
  key:
    | 'maisonVar'
    | 'silhouetteVar'
    | 'hardwareVar'
    | 'sortVar'
    | 'searchVar'
    | 'pageVar'
    | 'pageSizeVar'
    | 'limitVar'
    | 'featuredVar'
    | 'idsVar';
  legacyKey?:
    | 'maisonParam'
    | 'silhouetteParam'
    | 'hardwareParam'
    | 'sortParam'
    | 'searchParam'
    | 'pageParam'
    | 'limitParam'
    | 'featuredParam';
  label: string;
  placeholder: string;
  gqlType: string;
}> = [
  { key: 'maisonVar', legacyKey: 'maisonParam', label: 'Brand', placeholder: 'maison', gqlType: 'String' },
  { key: 'silhouetteVar', legacyKey: 'silhouetteParam', label: 'Style', placeholder: 'silhouette', gqlType: 'String' },
  { key: 'hardwareVar', legacyKey: 'hardwareParam', label: 'Hardware', placeholder: 'hardware', gqlType: 'String' },
  { key: 'sortVar', legacyKey: 'sortParam', label: 'Sort', placeholder: 'sort', gqlType: 'String' },
  { key: 'searchVar', legacyKey: 'searchParam', label: 'Search', placeholder: 'search', gqlType: 'String' },
  { key: 'pageVar', legacyKey: 'pageParam', label: 'Page', placeholder: 'page', gqlType: 'Int' },
  { key: 'pageSizeVar', label: 'Page Size', placeholder: 'pageSize', gqlType: 'Int' },
  { key: 'limitVar', legacyKey: 'limitParam', label: 'Limit', placeholder: 'limit', gqlType: 'Int' },
  { key: 'featuredVar', legacyKey: 'featuredParam', label: 'Featured Only', placeholder: 'featuredOnly', gqlType: 'Boolean' },
  { key: 'idsVar', label: 'Selected IDs', placeholder: 'ids', gqlType: '[ID!]' },
];

/**
 * Dynamic-first product source builder with GraphQL Query Variables:
 * - Default ('dynamic'): auto-pulls from the catalog with Featured pieces first.
 * - Optional ('manual'): hand-pick specific handbags to display in exact order.
 * - Pagination controls (`enablePagination`, `pageSize`).
 * - GraphQL Query Variables: operation name, `$variable` bindings, typed custom variables
 *   (static, route `:slug`, or URL param), optional raw JSON variables, and live GraphQL request preview.
 */
export const ProductQueryBuilder: React.FC<ProductQueryBuilderProps> = ({
  value,
  onChange,
  showPagination = true,
  defaultQueryVarsEnabled = false,
}) => {
  const [catalog, setCatalog] = useState<ProductRecord[]>([]);
  const [search, setSearch] = useState('');
  const [showQueryVars, setShowQueryVars] = useState<boolean>(
    Boolean(value?.queryVariables?.enabled ?? defaultQueryVarsEnabled)
  );
  const [previewTab, setPreviewTab] = useState<'variables' | 'query'>('variables');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    void adminApiProvider.listProducts().then(setCatalog);
  }, []);

  const ds: ProductDataSourceConfig = value ?? {
    entity: 'products',
    selectionMode: 'dynamic',
    maison: 'all',
    silhouette: 'all',
    hardware: 'all',
    sort: 'curated',
  };

  const qv: QueryVariablesConfig = {
    ...DEFAULT_GRAPHQL_VARS,
    enabled: defaultQueryVarsEnabled,
    syncToUrl: defaultQueryVarsEnabled,
    ...(ds.queryVariables ?? {}),
  };

  const mode = ds.selectionMode ?? 'dynamic';
  const selectedIds = ds.selectedIds ?? [];
  const customVars = qv.customVariables ?? [];

  const patch = (partial: Partial<ProductDataSourceConfig>) => {
    onChange({ ...ds, entity: 'products', ...partial });
  };

  const patchQueryVars = (partial: Partial<QueryVariablesConfig>) => {
    patch({
      queryVariables: {
        ...qv,
        ...partial,
      },
    });
  };

  const toggleManualProduct = (id: string) => {
    const next = selectedIds.includes(id)
      ? selectedIds.filter((x) => x !== id)
      : [...selectedIds, id];
    patch({ selectionMode: 'manual', selectedIds: next });
  };

  const addCustomVar = () => {
    const nextVar: CustomGraphqlVariable = {
      id: `gqlv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: customVars.length === 0 ? 'minYear' : `var_${customVars.length + 1}`,
      type: customVars.length === 0 ? 'number' : 'string',
      source: 'static',
      value: customVars.length === 0 ? '2020' : '',
    };
    patchQueryVars({ customVariables: [...customVars, nextVar] });
  };

  const updateCustomVar = (idx: number, partial: Partial<CustomGraphqlVariable>) => {
    patchQueryVars({
      customVariables: customVars.map((item, i) => (i === idx ? { ...item, ...partial } : item)),
    });
  };

  const removeCustomVar = (idx: number) => {
    patchQueryVars({ customVariables: customVars.filter((_, i) => i !== idx) });
  };

  const maisonOptions = Array.from(
    new Map(catalog.map((p) => [p.maisonKey, p.maison])).entries()
  );
  const silhouetteOptions = Array.from(new Set(catalog.map((p) => p.silhouette)));
  const hardwareOptions = Array.from(new Set(catalog.map((p) => p.hardwareType)));

  const rawJsonCheck = useMemo(
    () => parseRawGraphqlJson(qv.rawVariablesJson),
    [qv.rawVariablesJson]
  );

  const liveGraphqlRequest = useMemo(
    () => buildProductsGraphqlRequest({ ...ds, queryVariables: qv }, undefined, false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(ds), JSON.stringify(qv)]
  );

  const previewText = useMemo(() => {
    if (!liveGraphqlRequest) return '';
    return previewTab === 'variables'
      ? JSON.stringify(liveGraphqlRequest.variables, null, 2)
      : liveGraphqlRequest.query;
  }, [liveGraphqlRequest, previewTab]);

  const handleCopyPreview = () => {
    if (!previewText) return;
    void navigator.clipboard?.writeText(previewText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const inputCls =
    'h-8 w-full border border-control bg-surface px-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none';
  const monoInputCls =
    'h-8 w-full min-w-0 border border-control bg-surface px-2 font-mono text-[11px] text-ink focus:border-rose focus:outline-none';

  return (
    <div className="grid min-w-0 gap-3.5 border border-hairline bg-subtle p-3.5">
      <div>
        <p className="font-sans text-xs font-semibold text-heading">Connected Handbags</p>
        <p className="mt-0.5 font-sans text-[11px] text-ink-3">
          Pull automatically (featured bags first) or pick specific bags.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => patch({ selectionMode: 'dynamic', selectedIds: undefined })}
          className={`min-w-[120px] flex-1 cursor-pointer border px-2 py-1.5 text-center text-[11px] font-medium transition-colors ${
            mode === 'dynamic'
              ? 'border-[#122A55] bg-[#122A55] text-white'
              : 'border-hairline bg-surface text-ink-2 hover:border-gold'
          }`}
        >
          Dynamic (Auto-Pull)
        </button>
        <button
          type="button"
          onClick={() => patch({ selectionMode: 'manual' })}
          className={`min-w-[120px] flex-1 cursor-pointer border px-2 py-1.5 text-center text-[11px] font-medium transition-colors ${
            mode === 'manual'
              ? 'border-[#122A55] bg-[#122A55] text-white'
              : 'border-hairline bg-surface text-ink-2 hover:border-gold'
          }`}
        >
          Pick Specific Bags ({selectedIds.length})
        </button>
      </div>

      {mode === 'dynamic' ? (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="grid min-w-0 gap-1">
              <label className="font-sans text-[11px] font-medium text-ink-2">Brand</label>
              <select
                value={ds.maison ?? 'all'}
                onChange={(e) => patch({ maison: e.target.value })}
                className={inputCls}
              >
                <option value="all">All brands</option>
                {maisonOptions.map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid min-w-0 gap-1">
              <label className="font-sans text-[11px] font-medium text-ink-2">Bag Style</label>
              <select
                value={ds.silhouette ?? 'all'}
                onChange={(e) => patch({ silhouette: e.target.value })}
                className={inputCls}
              >
                <option value="all">All styles</option>
                {silhouetteOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid min-w-0 gap-1">
              <label className="font-sans text-[11px] font-medium text-ink-2">Hardware</label>
              <select
                value={ds.hardware ?? 'all'}
                onChange={(e) => patch({ hardware: e.target.value })}
                className={inputCls}
              >
                <option value="all">All hardware</option>
                {hardwareOptions.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid min-w-0 gap-1">
              <label className="font-sans text-[11px] font-medium text-ink-2">Sort Order</label>
              <select
                value={ds.sort ?? 'curated'}
                onChange={(e) =>
                  patch({ sort: e.target.value as ProductDataSourceConfig['sort'] })
                }
                className={inputCls}
              >
                <option value="curated">Featured first</option>
                <option value="year-desc">Newest first</option>
                <option value="year-asc">Oldest first</option>
                <option value="maison-asc">Brand (A–Z)</option>
                <option value="title-asc">Name (A–Z)</option>
              </select>
            </div>

            <div className="grid min-w-0 gap-1">
              <label className="font-sans text-[11px] font-medium text-ink-2">
                Max Bags (Total)
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={ds.limit ?? ''}
                placeholder="No limit"
                onChange={(e) =>
                  patch({ limit: e.target.value ? Number(e.target.value) : undefined })
                }
                className={inputCls}
              />
            </div>

            <div className="grid min-w-0 gap-1">
              <label className="font-sans text-[11px] font-medium text-ink-2">
                Default Keyword
              </label>
              <input
                type="text"
                value={ds.search ?? ''}
                placeholder="Optional search…"
                onChange={(e) => patch({ search: e.target.value || undefined })}
                className={inputCls}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 font-sans text-xs text-ink">
            <input
              type="checkbox"
              checked={Boolean(ds.featuredOnly)}
              onChange={(e) => patch({ featuredOnly: e.target.checked })}
              className="h-4 w-4 accent-[#B53555]"
            />
            <span>Show featured bags only</span>
          </label>
        </>
      ) : (
        <div className="grid gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search handbags to feature…"
            className="h-8 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
          />
          <div className="max-h-48 space-y-1 overflow-y-auto border border-hairline bg-surface p-1.5">
            {catalog
              .filter((p) =>
                `${p.fullName} ${p.maison}`.toLowerCase().includes(search.trim().toLowerCase())
              )
              .map((p) => {
                const checked = selectedIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`flex cursor-pointer items-center gap-2 px-2 py-1.5 text-xs ${
                      checked
                        ? 'bg-[#B53555]/10 font-medium text-heading'
                        : 'text-ink-2 hover:bg-subtle'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleManualProduct(p.id)}
                      className="h-3.5 w-3.5 accent-[#B53555]"
                    />
                    <img src={p.image} alt="" className="h-7 w-6 shrink-0 object-cover" />
                    <span className="truncate">{p.fullName}</span>
                  </label>
                );
              })}
          </div>
        </div>
      )}

      {/* Pagination Settings */}
      {showPagination && (
        <div className="grid gap-2 border-t border-hairline pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-heading">
              <input
                type="checkbox"
                checked={ds.enablePagination ?? true}
                onChange={(e) => patch({ enablePagination: e.target.checked })}
                className="h-4 w-4 accent-[#B53555]"
              />
              <span>Enable Pagination</span>
            </label>

            {(ds.enablePagination ?? true) && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-ink-3">Per page</span>
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={ds.pageSize ?? 6}
                  onChange={(e) =>
                    patch({ pageSize: Math.max(1, Number(e.target.value) || 6) })
                  }
                  aria-label="Items per page"
                  className="h-7 w-16 border border-control bg-surface px-2 text-xs text-ink focus:border-rose focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* GraphQL Query Variables */}
      <div className="min-w-0 border-t border-hairline pt-3">
        <button
          type="button"
          onClick={() => setShowQueryVars((prev) => !prev)}
          className="flex w-full cursor-pointer items-center justify-between gap-2 text-left"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading">
            <Braces className="h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden="true" />
            <span>GraphQL Query Variables</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-ink-3">
            <span
              className={
                qv.enabled
                  ? 'bg-[#122A55]/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-heading'
                  : ''
              }
            >
              {qv.enabled ? 'Active' : 'Off'}
            </span>
            {showQueryVars ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </span>
        </button>

        {showQueryVars && (
          <div className="mt-3 grid min-w-0 gap-3 border border-hairline bg-surface p-3">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs text-heading">
              <span className="font-medium">Enable GraphQL query variables</span>
              <input
                type="checkbox"
                checked={qv.enabled}
                onChange={(e) => patchQueryVars({ enabled: e.target.checked })}
                className="h-4 w-4 accent-[#B53555]"
              />
            </label>

            {qv.enabled && (
              <>
                <div className="grid gap-1">
                  <label className="text-[11px] font-medium text-ink-2">
                    GraphQL Operation Name
                  </label>
                  <input
                    type="text"
                    value={qv.operationName ?? 'GetProducts'}
                    onChange={(e) =>
                      patchQueryVars({
                        operationName: sanitizeGraphqlVarName(e.target.value),
                      })
                    }
                    placeholder="GetProducts"
                    className={monoInputCls}
                  />
                </div>

                {/* Standard GraphQL $Variable Bindings */}
                <div className="grid gap-1.5">
                  <span className="text-[11px] font-medium text-ink-2">
                    Mapped Variables (blank to omit)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {MAPPED_VAR_FIELDS.map((field) => {
                      const rawValue =
                        qv[field.key] ??
                        (field.legacyKey ? qv[field.legacyKey] : undefined) ??
                        field.placeholder;
                      return (
                        <div key={field.key} className="grid min-w-0 gap-0.5">
                          <label className="flex items-center justify-between gap-1 text-[10px] font-medium text-ink-3">
                            <span className="truncate">{field.label}</span>
                            <span className="font-mono text-[9px] opacity-75">{field.gqlType}</span>
                          </label>
                          <div className="flex w-full min-w-0 items-center">
                            <span className="inline-flex h-8 shrink-0 items-center border border-r-0 border-control bg-subtle px-1.5 font-mono text-[11px] text-ink-3">
                              $
                            </span>
                            <input
                              type="text"
                              value={rawValue}
                              onChange={(e) =>
                                patchQueryVars({
                                  [field.key]: e.target.value
                                    ? sanitizeGraphqlVarName(e.target.value)
                                    : '',
                                })
                              }
                              placeholder="Omit"
                              className="h-8 w-full min-w-0 flex-1 border border-control bg-surface px-1.5 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Typed GraphQL Variables */}
                <div className="grid gap-2 border-t border-hairline pt-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[11px] font-semibold text-heading">
                      Custom Variables ({customVars.length})
                    </span>
                    <button
                      type="button"
                      onClick={addCustomVar}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-subtle px-2 text-[11px] font-medium text-heading hover:border-rose"
                    >
                      <Plus className="h-3 w-3" aria-hidden="true" />
                      Add Variable
                    </button>
                  </div>

                  {customVars.length === 0 ? (
                    <p className="text-[10px] leading-relaxed text-ink-3">
                      Add custom GraphQL variables like <code className="font-mono">$minYear</code>,{' '}
                      <code className="font-mono">$origin</code>, or <code className="font-mono">$material</code>{' '}
                      (static, bound to page <code className="font-mono">:slug</code>, or read from a URL param).
                    </p>
                  ) : (
                    <div className="grid gap-2">
                      {customVars.map((cv, idx) => (
                        <div
                          key={cv.id}
                          className="grid min-w-0 gap-2 border border-hairline bg-subtle p-2.5"
                        >
                          <div className="flex min-w-0 items-center justify-between gap-1.5">
                            <div className="flex w-full min-w-0 flex-1 items-center">
                              <span className="inline-flex h-7 shrink-0 items-center border border-r-0 border-control bg-surface px-1.5 font-mono text-[11px] text-gold-ink">
                                $
                              </span>
                              <input
                                type="text"
                                aria-label="Variable name"
                                value={cv.name}
                                onChange={(e) =>
                                  updateCustomVar(idx, {
                                    name: sanitizeGraphqlVarName(e.target.value),
                                  })
                                }
                                placeholder="minYear"
                                className="h-7 w-full min-w-0 flex-1 border border-control bg-surface px-1.5 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeCustomVar(idx)}
                              aria-label="Remove variable"
                              className="inline-grid h-7 w-7 shrink-0 cursor-pointer place-items-center text-ink-3 hover:text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            <select
                              aria-label="GraphQL type"
                              value={cv.type}
                              onChange={(e) =>
                                updateCustomVar(idx, {
                                  type: e.target.value as GraphqlVariableValueType,
                                })
                              }
                              className="h-7 min-w-[95px] flex-1 border border-control bg-surface px-1.5 text-[11px] text-ink"
                            >
                              <option value="string">String</option>
                              <option value="number">Int / Float</option>
                              <option value="boolean">Boolean</option>
                              <option value="string_list">[String!]</option>
                              <option value="json">JSON</option>
                            </select>
                            <select
                              aria-label="Variable value source"
                              value={cv.source ?? 'static'}
                              onChange={(e) =>
                                updateCustomVar(idx, {
                                  source: e.target.value as GraphqlVariableSource,
                                })
                              }
                              className="h-7 min-w-[105px] flex-1 border border-control bg-surface px-1.5 text-[11px] text-ink"
                            >
                              <option value="static">Static value</option>
                              <option value="route_slug">Page :slug</option>
                              <option value="url_param">URL param</option>
                            </select>
                          </div>

                          {cv.source === 'url_param' && (
                            <input
                              type="text"
                              value={cv.sourceKey ?? ''}
                              onChange={(e) => updateCustomVar(idx, { sourceKey: e.target.value })}
                              placeholder="URL param key (e.g. min_year)"
                              className="h-7 w-full border border-control bg-surface px-2 font-mono text-[11px] text-ink"
                            />
                          )}

                          <input
                            type="text"
                            aria-label="Variable value"
                            value={cv.value}
                            onChange={(e) => updateCustomVar(idx, { value: e.target.value })}
                            placeholder={
                              cv.source === 'static' || !cv.source
                                ? cv.type === 'boolean'
                                  ? 'true or false'
                                  : cv.type === 'string_list'
                                    ? 'hermes, chanel'
                                    : cv.type === 'json'
                                      ? '{"min": 2020}'
                                      : 'Value'
                                : 'Fallback value if missing'
                            }
                            className="h-7 w-full border border-control bg-surface px-2 font-mono text-[11px] text-ink"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Extra Raw GraphQL JSON Variables */}
                <details className="border border-hairline bg-subtle/60">
                  <summary className="cursor-pointer px-2.5 py-2 text-[11px] font-medium text-heading">
                    Extra Variables JSON &amp; Custom Query
                  </summary>
                  <div className="grid gap-2.5 border-t border-hairline p-2.5">
                    <div className="grid gap-1">
                      <label className="text-[10px] font-medium text-ink-2">
                        Merge Raw Variables JSON (optional)
                      </label>
                      <textarea
                        rows={3}
                        spellCheck={false}
                        value={qv.rawVariablesJson ?? ''}
                        onChange={(e) => patchQueryVars({ rawVariablesJson: e.target.value })}
                        placeholder='{"minYear": 2019}'
                        className="w-full resize-y border border-control bg-[#1A1918] p-2 font-mono text-[11px] text-[#F2EDE4] focus:border-rose focus:outline-none"
                      />
                      {rawJsonCheck.error && (
                        <p role="alert" className="text-[10px] text-error">
                          {rawJsonCheck.error}
                        </p>
                      )}
                    </div>

                    <div className="grid gap-1">
                      <label className="text-[10px] font-medium text-ink-2">
                        Custom GraphQL Query Document (optional)
                      </label>
                      <textarea
                        rows={4}
                        spellCheck={false}
                        value={qv.queryDocument ?? ''}
                        onChange={(e) => patchQueryVars({ queryDocument: e.target.value })}
                        placeholder="Leave blank to auto-generate query GetProducts(...) { ... }"
                        className="w-full resize-y border border-control bg-[#1A1918] p-2 font-mono text-[11px] text-[#F2EDE4] focus:border-rose focus:outline-none"
                      />
                    </div>
                  </div>
                </details>

                <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px] text-ink-2">
                  <span>Also sync interactive filters to browser URL</span>
                  <input
                    type="checkbox"
                    checked={Boolean(qv.syncToUrl)}
                    onChange={(e) => patchQueryVars({ syncToUrl: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#B53555]"
                  />
                </label>

                {/* Live GraphQL Request Payload Preview */}
                {liveGraphqlRequest && (
                  <div className="grid min-w-0 gap-1.5 border border-hairline bg-[#1A1918] p-2.5 text-[#F2EDE4]">
                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-white/15 pb-1.5">
                      <div className="flex gap-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setPreviewTab('variables')}
                          className={`cursor-pointer px-2 py-0.5 font-mono ${
                            previewTab === 'variables'
                              ? 'bg-[#B53555] text-white'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          Variables JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewTab('query')}
                          className={`cursor-pointer px-2 py-0.5 font-mono ${
                            previewTab === 'query'
                              ? 'bg-[#B53555] text-white'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          GraphQL Query
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPreview}
                        className="inline-flex cursor-pointer items-center gap-1 border border-white/20 px-1.5 py-0.5 font-sans text-[10px] text-white/85 hover:border-[#DFB572] hover:text-white"
                      >
                        {copied ? (
                          <>
                            <Check className="h-2.5 w-2.5 text-[#4ADE80]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-2.5 w-2.5" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="max-h-40 overflow-auto font-mono text-[10px] leading-relaxed whitespace-pre-wrap break-all">
                      {previewText}
                    </pre>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
