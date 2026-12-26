import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Database, ExternalLink, FileText, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { PageRecord } from '../../types/cms';
import { normalizeSlug } from '../../utils/catalogQuery';
import {
  buildDynamicPreviewPath,
  ensureDynamicSlugPattern,
  extractDynamicParamName,
  isDynamicSlugPattern,
  stripDynamicSlugPattern,
} from '../../utils/dynamicRouteMatch';
import { useAdminDialog } from '../components/AdminDialogContext';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';

interface PagesListPageProps {
  basePath: string;
}

export const PagesListPage: React.FC<PagesListPageProps> = ({ basePath }) => {
  const navigate = useNavigate();
  const { confirm } = useAdminDialog();
  const toast = useAdminToast();
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [variant, setVariant] = useState<'inner' | 'home'>('inner');
  const [dynamicDataEnabled, setDynamicDataEnabled] = useState(false);
  const [dynamicEntity, setDynamicEntity] = useState<'product'>('product');
  const [creating, setCreating] = useState(false);

  const prefix = basePath.replace(/\/+$/, '');

  const load = async () => {
    setLoading(true);
    try {
      const list = await adminApiProvider.listAllPages();
      setPages(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to load pages.', 'Load failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slug || slug.startsWith('/')) {
      const generated = value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s/-]/g, '')
        .replace(/\s+/g, '-');
      const baseSlug = generated ? `/${generated.replace(/^\/+/, '')}` : '';
      setSlug(
        baseSlug && dynamicDataEnabled ? ensureDynamicSlugPattern(baseSlug) : baseSlug
      );
    }
  };

  const handleToggleDynamicCreate = (checked: boolean) => {
    setDynamicDataEnabled(checked);
    if (checked) {
      setSlug((prev) => ensureDynamicSlugPattern(prev.trim() || '/testpage'));
    } else {
      setSlug((prev) => stripDynamicSlugPattern(prev));
    }
  };

  const handleCreateSlugChange = (nextRaw: string) => {
    setSlug(nextRaw);
    if (isDynamicSlugPattern(nextRaw) && !dynamicDataEnabled) {
      setDynamicDataEnabled(true);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      toast.error('Please enter both a Page Name and a Page Address (URL).', 'Missing details');
      return;
    }
    const finalSlug = dynamicDataEnabled
      ? ensureDynamicSlugPattern(slug.trim())
      : slug.trim();
    const normalizedFinal = normalizeSlug(finalSlug).toLowerCase();
    if (pages.some((p) => normalizeSlug(p.slug).toLowerCase() === normalizedFinal)) {
      toast.error(
        `A page with URL "${normalizedFinal}" already exists. Choose a different URL.`,
        'Duplicate page URL'
      );
      return;
    }
    setCreating(true);
    try {
      const isDyn = dynamicDataEnabled || isDynamicSlugPattern(finalSlug);
      const created = await adminApiProvider.createPage({
        name: name.trim(),
        slug: finalSlug,
        title: `${name.trim()} — Purse TIME`,
        description: description.trim() || `${name.trim()} at Purse TIME showroom.`,
        pageVariant: variant,
        ...(isDyn
          ? {
              dataSource: {
                enabled: true,
                entity: dynamicEntity,
                paramName: extractDynamicParamName(finalSlug),
                previewSlug: 'hermes-kelly-25-red-calfskin',
              },
            }
          : {}),
      });
      setShowCreate(false);
      setName('');
      setSlug('');
      setDescription('');
      setDynamicDataEnabled(false);
      toast.success(`Created "${created.page.name}" (${created.page.slug}).`);
      navigate(`${prefix}/pages/${created.page.id}/editor`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create page.', 'Create failed');
    } finally {
      setCreating(false);
    }
  };

  const togglePublishStatus = async (page: PageRecord) => {
    if (page.slug === '/') return;
    const nextStatus = page.status === 'published' ? 'draft' : 'published';
    try {
      const full = await adminApiProvider.getPageForEditor(page.id);
      if (!full) {
        toast.error(`Could not load "${page.name}".`, 'Update failed');
        return;
      }
      await adminApiProvider.savePage(
        { ...full.page, status: nextStatus },
        full.elements,
        { publish: nextStatus === 'published', author: 'Admin' }
      );
      await load();
      toast.success(
        nextStatus === 'published'
          ? `"${page.name}" is now live on the showroom.`
          : `"${page.name}" moved back to Draft.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to change page status.',
        'Status update failed'
      );
    }
  };

  const handleDelete = async (page: PageRecord) => {
    if (page.slug === '/' || page.slug === '/404') return;
    const ok = await confirm({
      title: 'Delete Page',
      message: `Permanently delete "${page.name}" (${page.slug})? This action cannot be undone.`,
      confirmLabel: 'Delete Page',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApiProvider.deletePage(page.id);
      await load();
      toast.success(`Deleted "${page.name}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete page.', 'Delete failed');
    }
  };

  const publishedCount = useMemo(
    () => pages.filter((p) => p.status === 'published').length,
    [pages]
  );
  const draftCount = useMemo(
    () => pages.filter((p) => p.status !== 'published').length,
    [pages]
  );

  const visiblePages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (statusFilter === 'published' && p.status !== 'published') return false;
      if (statusFilter === 'draft' && p.status === 'published') return false;
      if (!q) return true;
      return `${p.name} ${p.slug} ${p.title}`.toLowerCase().includes(q);
    });
  }, [pages, search, statusFilter]);

  const getOverrideBadges = (page: PageRecord): string[] => {
    const tags: string[] = [];
    if (page.overrides?.header?.mode && page.overrides.header.mode !== 'inherit') {
      tags.push(page.overrides.header.mode === 'hidden' ? 'No Header' : 'Custom Header');
    }
    if (page.overrides?.menu?.mode && page.overrides.menu.mode !== 'inherit') {
      tags.push(page.overrides.menu.mode === 'hidden' ? 'No Menu' : 'Custom Side Menu');
    }
    if (page.overrides?.footer?.mode && page.overrides.footer.mode !== 'inherit') {
      tags.push(page.overrides.footer.mode === 'hidden' ? 'No Footer' : 'Custom Footer');
    }
    if (page.overrides?.disableGlobalModalTriggers) {
      tags.push('No Auto-Popups');
    }
    if ((page.overrides?.modalTriggers ?? []).some((t) => t.enabled)) {
      tags.push('Modal Trigger');
    }
    if (page.customScripts?.enabled) {
      tags.push('Custom JS');
    }
    return tags;
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-heading">Pages</h1>
          <p className="mt-1 font-sans text-sm text-ink-2">
            Edit page copy, images, and layouts live—or customize headers, side menus, and footers
            per page.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex h-10 cursor-pointer items-center gap-2 bg-[#122A55] px-4 font-sans text-sm font-medium text-white transition-colors hover:bg-[#B53555]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Page
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="mt-6 grid gap-4 border border-gold/50 bg-surface p-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-base font-semibold text-heading">Create a New Page</h2>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="cursor-pointer text-xs text-ink-3 hover:text-ink"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Page Name</label>
              <input
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="e.g. Leather Care Guide"
                className="h-10 border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">
                Page Address (URL — supports nested paths &amp; <code className="font-mono">:slug</code>)
              </label>
              <input
                required
                value={slug}
                onChange={(e) => handleCreateSlugChange(e.target.value)}
                placeholder={dynamicDataEnabled ? '/testpage/:slug' : '/journal/leather-care'}
                className="h-10 border border-control bg-bg px-3 font-mono text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
          </div>

          {/* Dynamic Page Data Source Toggle */}
          <div className="grid gap-3 border border-hairline bg-subtle p-3.5">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-2 font-medium text-heading">
                <Database className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                Dynamic page — pull live handbag data from URL <code className="font-mono">:slug</code>
              </span>
              <input
                type="checkbox"
                checked={dynamicDataEnabled}
                onChange={(e) => handleToggleDynamicCreate(e.target.checked)}
                className="h-4 w-4 accent-[#B53555]"
              />
            </label>
            {dynamicDataEnabled && (
              <div className="grid grid-cols-1 gap-3 border-t border-hairline pt-3 sm:grid-cols-2">
                <div className="grid gap-1">
                  <label className="text-[11px] font-medium text-heading">Data Source</label>
                  <select
                    value={dynamicEntity}
                    onChange={(e) => setDynamicEntity(e.target.value as 'product')}
                    className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                  >
                    <option value="product">Handbag Listing (Product by :slug)</option>
                  </select>
                </div>
                <div className="grid gap-1">
                  <span className="text-[11px] font-medium text-heading">Example Live URL</span>
                  <code className="flex h-9 items-center truncate border border-hairline bg-surface px-2.5 font-mono text-[11px] text-ink-2">
                    {buildDynamicPreviewPath(
                      ensureDynamicSlugPattern(slug.trim() || '/testpage'),
                      'hermes-kelly-25-red-calfskin'
                    )}
                  </code>
                </div>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Short Description (SEO)</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="One sentence summarizing this page for search engines"
                className="h-10 border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
              />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Header Style</label>
              <select
                value={variant}
                onChange={(e) => setVariant(e.target.value as 'inner' | 'home')}
                className="h-10 border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
              >
                <option value="inner">Standard Page (solid top spacing)</option>
                <option value="home">Full-Bleed Campaign Hero (transparent header over photo)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="h-10 cursor-pointer border border-control px-4 text-sm text-ink hover:bg-raised"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="h-10 cursor-pointer bg-[#B53555] px-5 text-sm font-medium text-white hover:bg-[#122A55] disabled:opacity-60"
            >
              {creating ? 'Creating…' : 'Create & Open Editor'}
            </button>
          </div>
        </form>
      )}

      {/* Search + Status Filter Toolbar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-60 flex-1 max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pages by name or URL…"
            className="h-10 w-full border border-control bg-surface pr-3 pl-9 text-xs text-ink focus:border-rose focus:outline-none"
          />
        </div>
        <div className="flex gap-1 border border-hairline bg-surface p-0.5 text-xs">
          {(
            [
              ['all', `All (${pages.length})`],
              ['published', `Live (${publishedCount})`],
              ['draft', `Draft (${draftCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`cursor-pointer px-3 py-1.5 font-medium transition-colors ${
                statusFilter === key
                  ? 'bg-[#122A55] text-white'
                  : 'text-ink-2 hover:text-heading'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Reconciled filtered count */}
      {!loading && (
        <p className="mt-4 text-xs text-ink-3">
          Showing <span className="font-medium text-heading">{visiblePages.length}</span> of{' '}
          <span className="font-medium text-heading">{pages.length}</span>{' '}
          {pages.length === 1 ? 'page' : 'pages'}
        </p>
      )}

      <div className="mt-2 border border-hairline bg-surface">
        {loading ? (
          <div className="grid gap-3 p-5" aria-busy="true">
            {[0, 1, 2, 3].map((n) => (
              <div key={n} className="h-12 animate-pulse bg-raised/70" />
            ))}
          </div>
        ) : visiblePages.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-heading">No pages match your filter.</p>
            <p className="mt-1 text-xs text-ink-3">
              Clear the search or switch status filter to see all showroom pages.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
              }}
              className="mt-4 inline-flex h-9 cursor-pointer items-center border border-control bg-surface px-4 text-xs font-medium text-heading hover:border-rose"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left font-sans text-sm">
              <thead>
                <tr className="border-b border-hairline bg-subtle text-xs font-medium text-ink-3">
                  <th className="px-4 py-3">Page</th>
                  <th className="px-4 py-3">URL Address</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Design Settings</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visiblePages.map((page) => {
                  const overrideTags = getOverrideBadges(page);
                  return (
                    <tr
                      key={page.id}
                      className="border-b border-hairline transition-colors hover:bg-subtle/60"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`${prefix}/pages/${page.id}/editor`}
                                className="font-medium text-heading hover:text-accent-ink"
                              >
                                {page.name}
                              </Link>
                              {page.slug === '/404' && (
                                <span className="bg-[#122A55]/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-heading">
                                  404 Page
                                </span>
                              )}
                              {(page.dataSource?.enabled || isDynamicSlugPattern(page.slug)) && (
                                <span className="inline-flex items-center gap-1 bg-[#B47C2E]/18 px-1.5 py-0.5 font-mono text-[10px] font-medium text-gold-ink">
                                  <Database className="h-2.5 w-2.5" aria-hidden="true" />
                                  Dynamic · :{extractDynamicParamName(page.slug)}
                                </span>
                              )}
                            </div>
                            <p className="line-clamp-1 text-xs text-ink-3">{page.title}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-ink-2">{page.slug}</td>
                      <td className="px-4 py-3.5">
                        {page.slug === '/' ? (
                          <span className="inline-block bg-[#16A34A]/15 px-2.5 py-0.5 text-xs font-medium text-[#15803D] dark:text-[#4ADE80]">
                            Live (Home)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void togglePublishStatus(page)}
                            title={
                              page.status === 'published'
                                ? 'Click to unpublish to Draft'
                                : 'Click to publish live'
                            }
                            className={`inline-block cursor-pointer border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                              page.status === 'published'
                                ? 'border-[#16A34A]/30 bg-[#16A34A]/15 text-[#15803D] hover:bg-[#16A34A]/25 dark:text-[#4ADE80]'
                                : 'border-[#D97706]/35 bg-[#D97706]/15 text-[#B45309] hover:bg-[#D97706]/25 dark:text-[#FBBF24]'
                            }`}
                          >
                            {page.status === 'published' ? 'Live' : 'Draft'}
                          </button>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-2">
                        {overrideTags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {overrideTags.map((tag) => (
                              <span
                                key={tag}
                                className="bg-[#B53555]/12 px-2 py-0.5 text-[11px] font-medium text-accent-ink"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-ink-3">Global Default</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`${prefix}/pages/${page.id}/editor`}
                            className="inline-flex h-8 items-center gap-1.5 border border-control px-3 text-xs font-medium text-heading transition-colors hover:border-rose hover:bg-rose hover:text-white"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit Page
                          </Link>
                          {page.status === 'published' && (
                            <a
                              href={
                                page.slug === '/product'
                                  ? '/product/hermes-kelly-25-red-calfskin'
                                  : isDynamicSlugPattern(page.slug)
                                    ? buildDynamicPreviewPath(
                                        page.slug,
                                        page.dataSource?.previewSlug ||
                                          'hermes-kelly-25-red-calfskin'
                                      )
                                    : page.slug
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open live page"
                              aria-label={`Open live ${page.name}`}
                              className="inline-grid h-8 w-8 place-items-center border border-hairline text-ink-2 hover:border-gold hover:text-heading"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                          {page.slug !== '/' && page.slug !== '/404' && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(page)}
                              title="Delete page"
                              aria-label={`Delete ${page.name}`}
                              className="inline-grid h-8 w-8 cursor-pointer place-items-center border border-hairline text-ink-3 hover:border-error hover:text-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
