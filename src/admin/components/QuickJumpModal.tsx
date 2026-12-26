import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  FileText,
  Image as ImageIcon,
  Layers,
  Mail,
  MessageSquare,
  PanelRight,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import type { ProductRecord } from '../../types/catalog';
import type { GlobalElementRecord, PageRecord } from '../../types/cms';
import { adminApiProvider } from '../providers/adminApiProvider';

interface QuickJumpModalProps {
  open: boolean;
  basePath: string;
  onClose: () => void;
}

interface QuickJumpEntry {
  id: string;
  group: 'Quick Tasks' | 'Pages' | 'Handbags' | 'Global Design';
  title: string;
  subtitle: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  thumb?: string;
}

/**
 * Keyboard-accessible Quick Jump search palette (`Ctrl+K` / `Cmd+K`) so non-technical
 * showroom staff can find any page, handbag, or task in seconds without hunting menus.
 */
export const QuickJumpModal: React.FC<QuickJumpModalProps> = ({ open, basePath, onClose }) => {
  const navigate = useNavigate();
  const prefix = basePath.replace(/\/+$/, '');
  const [query, setQuery] = useState('');
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [globals, setGlobals] = useState<GlobalElementRecord[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    void Promise.all([
      adminApiProvider.listAllPages(),
      adminApiProvider.listProducts(),
      adminApiProvider.listGlobalElements(),
    ]).then(([pgs, prods, globs]) => {
      setPages(pgs);
      setProducts(prods);
      setGlobals(globs);
    });
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, [open]);

  const entries = useMemo<QuickJumpEntry[]>(() => {
    const tasks: QuickJumpEntry[] = [
      {
        id: 'task-new-handbag',
        group: 'Quick Tasks',
        title: 'Add a New Handbag',
        subtitle: 'Create a new bag listing in the catalog',
        to: `${prefix}/products/new`,
        icon: Plus,
      },
      {
        id: 'task-side-menu',
        group: 'Quick Tasks',
        title: 'Edit Side Menu',
        subtitle: 'Update menu layout, colors, and dropdown links',
        to: `${prefix}/elements?tab=menu`,
        icon: PanelRight,
      },
      {
        id: 'task-header',
        group: 'Quick Tasks',
        title: 'Edit Header & Logo',
        subtitle: 'Update top navigation links and brand logos',
        to: `${prefix}/elements?tab=header`,
        icon: Layers,
      },
      {
        id: 'task-modals',
        group: 'Quick Tasks',
        title: 'Manage Modals & Auto Triggers',
        subtitle: 'Create popups and configure timed, scroll, or exit triggers',
        to: `${prefix}/elements?tab=modal`,
        icon: MessageSquare,
      },
      {
        id: 'task-inquiries',
        group: 'Quick Tasks',
        title: 'Open Inquiries',
        subtitle: 'Read and reply to customer questions',
        to: `${prefix}/inquiries`,
        icon: Mail,
      },
      {
        id: 'task-media',
        group: 'Quick Tasks',
        title: 'Open Media Library',
        subtitle: 'Upload and manage photos and videos',
        to: `${prefix}/media`,
        icon: ImageIcon,
      },
      {
        id: 'task-settings',
        group: 'Quick Tasks',
        title: 'Site Settings',
        subtitle: 'Brand name, default logos, SEO, and demo reset',
        to: `${prefix}/settings`,
        icon: Settings,
      },
    ];

    const pageItems: QuickJumpEntry[] = pages.map((p) => ({
      id: `pg-${p.id}`,
      group: 'Pages',
      title: `Edit ${p.name}`,
      subtitle: `${p.slug} · ${p.status === 'published' ? 'Live' : 'Draft'}`,
      to: `${prefix}/pages/${p.id}/editor`,
      icon: FileText,
    }));

    const productItems: QuickJumpEntry[] = products.map((p) => ({
      id: `prod-${p.id}`,
      group: 'Handbags',
      title: p.fullName,
      subtitle: `${p.maison} · ${p.origin}${p.featured ? ' · Featured' : ''}`,
      to: `${prefix}/products/${p.id}`,
      icon: ShoppingBag,
      thumb: p.image,
    }));

    const globalItems: QuickJumpEntry[] = globals.map((g) => ({
      id: `glob-${g.id}`,
      group: 'Global Design',
      title: g.name,
      subtitle: `${g.slot === 'menu' ? 'Side Menu' : g.slot}${g.isDefaultForSlot ? ' · Site Default' : ''}`,
      to: `${prefix}/elements?tab=${g.slot}`,
      icon: g.slot === 'menu' ? PanelRight : Layers,
    }));

    return [...tasks, ...pageItems, ...productItems, ...globalItems];
  }, [pages, products, globals, prefix]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 14);
    return entries
      .filter((e) => `${e.title} ${e.subtitle} ${e.group}`.toLowerCase().includes(q))
      .slice(0, 16);
  }, [entries, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const choose = (entry: QuickJumpEntry) => {
    onClose();
    navigate(entry.to);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && filtered[activeIdx]) {
      e.preventDefault();
      choose(filtered[activeIdx]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick Jump navigation"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-[120] flex items-start justify-center bg-black/55 px-4 pt-[12vh] backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl overflow-hidden border border-gold/50 bg-surface shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any page, handbag, side menu, or action…"
            className="h-8 flex-1 bg-transparent font-sans text-sm text-ink placeholder:text-ink-3 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="inline-grid h-7 w-7 cursor-pointer place-items-center text-ink-3 hover:text-heading"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[56vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-ink-3">
              No matching pages, handbags, or actions for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul role="listbox" className="grid gap-0.5">
              {filtered.map((item, idx) => {
                const Icon = item.icon;
                const active = idx === activeIdx;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => choose(item)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors ${
                        active ? 'bg-[#122A55] text-white' : 'text-ink hover:bg-subtle'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {item.thumb ? (
                          <img
                            src={item.thumb}
                            alt=""
                            className="h-8 w-7 shrink-0 border border-hairline object-cover"
                          />
                        ) : (
                          <span
                            className={`inline-grid h-8 w-8 shrink-0 place-items-center border ${
                              active
                                ? 'border-white/25 bg-white/10 text-[#DFB572]'
                                : 'border-hairline bg-subtle text-gold-ink'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">{item.title}</p>
                          <p
                            className={`truncate text-[11px] ${
                              active ? 'text-[#D4DCE8]' : 'text-ink-3'
                            }`}
                          >
                            {item.group} · {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        aria-hidden="true"
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-[#DFB572]' : 'text-ink-3 opacity-50'
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-subtle px-4 py-2 text-[11px] text-ink-3">
          <span>Use ↑ ↓ arrows and Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
