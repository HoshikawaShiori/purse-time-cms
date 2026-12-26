import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import type { CatalogSortKey, ProductRecord } from '../../types/catalog';
import { applyProductQuery } from '../../utils/catalogQuery';
import { useAdminDialog } from '../components/AdminDialogContext';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';

interface ProductsListPageProps {
  basePath: string;
}

export const ProductsListPage: React.FC<ProductsListPageProps> = ({ basePath }) => {
  const { confirm } = useAdminDialog();
  const toast = useAdminToast();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [query, setQuery] = useState('');
  const [maisonFilter, setMaisonFilter] = useState('all');
  const [silhouetteFilter, setSilhouetteFilter] = useState('all');
  const [hardwareFilter, setHardwareFilter] = useState('all');
  const [priorityOnly, setPriorityOnly] = useState(false);
  const [sort, setSort] = useState<CatalogSortKey>('curated');
  const [loading, setLoading] = useState(true);
  const prefix = basePath.replace(/\/+$/, '');

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminApiProvider.listProducts();
      setProducts(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load handbags.', 'Load failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const maisonOptions = useMemo(
    () => Array.from(new Map(products.map((p) => [p.maisonKey, p.maison])).entries()),
    [products]
  );
  const silhouetteOptions = useMemo(
    () => Array.from(new Set(products.map((p) => p.silhouette))),
    [products]
  );
  const hardwareOptions = useMemo(
    () => Array.from(new Set(products.map((p) => p.hardwareType))),
    [products]
  );

  const filtered = useMemo(() => {
    const base = applyProductQuery(products, {
      maison: maisonFilter,
      silhouette: silhouetteFilter,
      hardware: hardwareFilter,
      featuredOnly: priorityOnly,
      sort,
    });
    if (!query.trim()) return base;
    const q = query.trim().toLowerCase();
    return base.filter((p) =>
      `${p.fullName} ${p.slug} ${p.material} ${p.origin}`.toLowerCase().includes(q)
    );
  }, [products, maisonFilter, silhouetteFilter, hardwareFilter, priorityOnly, sort, query]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    maisonFilter !== 'all' ||
    silhouetteFilter !== 'all' ||
    hardwareFilter !== 'all' ||
    priorityOnly;

  const clearFilters = () => {
    setQuery('');
    setMaisonFilter('all');
    setSilhouetteFilter('all');
    setHardwareFilter('all');
    setPriorityOnly(false);
  };

  const togglePriority = async (p: ProductRecord) => {
    const updated: ProductRecord = { ...p, featured: !p.featured };
    setProducts((prev) => prev.map((item) => (item.id === p.id ? updated : item)));
    try {
      await adminApiProvider.saveProduct(updated);
      toast.success(
        updated.featured
          ? `"${p.title}" is now featured first in galleries and sliders.`
          : `Removed featured status from "${p.title}".`
      );
    } catch (err) {
      setProducts((prev) => prev.map((item) => (item.id === p.id ? p : item)));
      toast.error(err instanceof Error ? err.message : 'Unable to update handbag.', 'Update failed');
    }
  };

  const handleDuplicate = async (p: ProductRecord) => {
    const existingSlugs = new Set(products.map((item) => item.slug.toLowerCase()));
    let slug = `${p.slug}-copy`;
    let n = 2;
    while (existingSlugs.has(slug.toLowerCase())) {
      slug = `${p.slug}-copy-${n}`;
      n += 1;
    }
    const copy: ProductRecord = {
      ...JSON.parse(JSON.stringify(p)),
      id: `prod-${Date.now().toString(36)}`,
      slug,
      title: `${p.title} (Copy)`,
      fullName: `${p.fullName} (Copy)`,
      featured: false,
      order: products.length + 1,
    };
    try {
      await adminApiProvider.saveProduct(copy);
      await load();
      toast.success(`Duplicated "${p.title}" as "${copy.title}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to duplicate handbag.', 'Duplicate failed');
    }
  };

  const handleDelete = async (p: ProductRecord) => {
    const ok = await confirm({
      title: 'Delete Handbag',
      message: `Remove "${p.fullName}" from your catalog?`,
      confirmLabel: 'Delete Handbag',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApiProvider.deleteProduct(p.id);
      await load();
      toast.success(`Removed "${p.title}" from catalog.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete handbag.', 'Delete failed');
    }
  };

  const selectCls =
    'h-10 border border-control bg-surface px-3 text-xs text-ink focus:border-rose focus:outline-none';

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-heading">
            Handbags
          </h1>
          <p className="mt-1 font-sans text-sm text-ink-2">
            Mark a bag as Featured to show it first in galleries and sliders.
          </p>
        </div>
        <Link
          to={`${prefix}/products/new`}
          className="inline-flex h-10 items-center gap-2 bg-[#122A55] px-4 font-sans text-sm font-medium text-white transition-colors hover:bg-[#B53555]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Handbag
        </Link>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-56 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by bag name, brand, or material…"
            className="h-10 w-full border border-control bg-surface pr-3 pl-9 text-xs text-ink focus:border-rose focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by brand"
          value={maisonFilter}
          onChange={(e) => setMaisonFilter(e.target.value)}
          className={selectCls}
        >
          <option value="all">All Brands</option>
          {maisonOptions.map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by bag style"
          value={silhouetteFilter}
          onChange={(e) => setSilhouetteFilter(e.target.value)}
          className={selectCls}
        >
          <option value="all">All Styles</option>
          {silhouetteOptions.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by hardware"
          value={hardwareFilter}
          onChange={(e) => setHardwareFilter(e.target.value)}
          className={selectCls}
        >
          <option value="all">All Hardware</option>
          {hardwareOptions.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort handbags"
          value={sort}
          onChange={(e) => setSort(e.target.value as CatalogSortKey)}
          className={selectCls}
        >
          <option value="curated">Sort: Featured First</option>
          <option value="year-desc">Sort: Newest First</option>
          <option value="year-asc">Sort: Oldest First</option>
          <option value="maison-asc">Sort: Brand (A–Z)</option>
          <option value="title-asc">Sort: Name (A–Z)</option>
        </select>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 border border-hairline bg-surface px-3 text-xs text-heading">
          <input
            type="checkbox"
            checked={priorityOnly}
            onChange={(e) => setPriorityOnly(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#B53555]"
          />
          Featured only
        </label>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="h-10 cursor-pointer px-2 text-xs font-medium text-accent-ink underline hover:text-heading"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Reconciled filtered total */}
      {!loading && (
        <p className="mt-4 text-xs text-ink-3">
          Showing <span className="font-medium text-heading">{filtered.length}</span> of{' '}
          <span className="font-medium text-heading">{products.length}</span>{' '}
          {products.length === 1 ? 'handbag' : 'handbags'}
        </p>
      )}

      <div className="mt-2 border border-hairline bg-surface">
        {loading ? (
          <div className="grid gap-3 p-5" aria-busy="true">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="h-14 animate-pulse bg-raised/70" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-heading">
              {products.length === 0
                ? 'Your showroom catalog is empty.'
                : 'No handbags match your current filters.'}
            </p>
            <p className="mt-1 text-xs text-ink-3">
              {products.length === 0
                ? 'Add your first handbag listing to populate galleries and carousels.'
                : 'Try broadening your search or clearing the active filter selections.'}
            </p>
            <div className="mt-4 flex justify-center gap-2">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-9 cursor-pointer items-center border border-control bg-surface px-4 text-xs font-medium text-heading hover:border-rose"
                >
                  Clear Filters
                </button>
              ) : (
                <Link
                  to={`${prefix}/products/new`}
                  className="inline-flex h-9 items-center gap-1.5 bg-[#122A55] px-4 text-xs font-medium text-white hover:bg-[#B53555]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Your First Handbag
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left font-sans text-sm">
              <thead>
                <tr className="border-b border-hairline bg-subtle text-xs font-medium text-ink-3">
                  <th className="px-4 py-3">Handbag</th>
                  <th className="px-4 py-3">Page URL</th>
                  <th className="px-4 py-3">Key Details</th>
                  <th className="px-4 py-3">Featured</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-hairline transition-colors hover:bg-subtle/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.image}
                          alt={p.fullName}
                          className="h-12 w-10 shrink-0 border border-hairline object-cover"
                        />
                        <div>
                          <Link
                            to={`${prefix}/products/${p.id}`}
                            className="font-medium text-heading hover:text-accent-ink"
                          >
                            {p.title}
                          </Link>
                          <p className="text-xs text-ink-3">
                            {p.maison} · {p.origin}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-2">/product/{p.slug}</td>
                    <td className="px-4 py-3 text-xs text-ink-2">{p.spec}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        aria-pressed={p.featured}
                        onClick={() => void togglePriority(p)}
                        title={
                          p.featured
                            ? 'Click to unmark as featured'
                            : 'Click to show this bag first in collections'
                        }
                        className={`inline-flex cursor-pointer items-center gap-1 border px-2.5 py-1 text-xs font-medium transition-colors ${
                          p.featured
                            ? 'border-[#B47C2E]/40 bg-[#B47C2E]/15 text-gold-ink hover:bg-[#B47C2E]/25'
                            : 'border-hairline bg-surface text-ink-3 hover:border-gold hover:text-heading'
                        }`}
                      >
                        <Star
                          className={`h-3 w-3 ${p.featured ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        {p.featured ? 'Featured' : 'Regular'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`${prefix}/products/${p.id}`}
                          className="inline-flex h-8 items-center gap-1.5 border border-control px-3 text-xs font-medium text-heading transition-colors hover:border-rose hover:bg-rose hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleDuplicate(p)}
                          title="Duplicate listing"
                          aria-label={`Duplicate ${p.title}`}
                          className="inline-grid h-8 w-8 cursor-pointer place-items-center border border-hairline text-ink-2 hover:border-gold hover:text-heading"
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <a
                          href={`/product/${encodeURIComponent(p.slug)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open live product page"
                          aria-label={`View live ${p.title}`}
                          className="inline-grid h-8 w-8 place-items-center border border-hairline text-ink-2 hover:border-gold hover:text-heading"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p)}
                          title="Delete piece"
                          aria-label={`Delete ${p.title}`}
                          className="inline-grid h-8 w-8 cursor-pointer place-items-center border border-hairline text-ink-3 hover:border-error hover:text-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
