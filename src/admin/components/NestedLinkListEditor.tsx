import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FolderPlus,
  Plus,
  Trash2,
} from 'lucide-react';
import type { GlobalElementRecord } from '../../types/cms';
import type { NavLinkItem } from '../../types/site';
import { adminApiProvider } from '../providers/adminApiProvider';

interface NestedLinkListEditorProps {
  title: string;
  links: NavLinkItem[];
  onChange: (next: NavLinkItem[]) => void;
  /** Allow nesting dropdown children (up to depth 2) */
  allowNesting?: boolean;
  depth?: number;
  modals?: GlobalElementRecord[];
}

function getLinkActionGroup(link: NavLinkItem): 'navigate' | 'scroll_section' | 'open_modal' {
  if (link.action === 'open_modal' || link.action === 'open_inquiry') return 'open_modal';
  if (link.action === 'scroll_section') return 'scroll_section';
  return 'navigate';
}

/**
 * Recursive visual menu link editor supporting single links AND grouped nested dropdowns,
 * with full 3-way action support: Open Page/URL, Scroll to Section, or Open Modal.
 */
export const NestedLinkListEditor: React.FC<NestedLinkListEditorProps> = ({
  title,
  links,
  onChange,
  allowNesting = true,
  depth = 0,
  modals: modalsProp,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>({});
  const [fetchedModals, setFetchedModals] = useState<GlobalElementRecord[]>([]);
  const canNestHere = allowNesting && depth < 2;

  useEffect(() => {
    if (modalsProp) return;
    let active = true;
    void adminApiProvider
      .listGlobalElements()
      .then((list) => {
        if (active) setFetchedModals(list.filter((g) => g.slot === 'modal'));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [modalsProp]);

  const modals = modalsProp ?? fetchedModals;

  const updateAt = (idx: number, patch: Partial<NavLinkItem>) => {
    onChange(links.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= links.length) return;
    const next = [...links];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const removeAt = (idx: number) => {
    onChange(links.filter((_, i) => i !== idx));
  };

  const addSingleLink = () => {
    onChange([...links, { label: 'New Link', href: '/gallery' }]);
  };

  const addDropdownGroup = () => {
    const newIdx = links.length;
    onChange([
      ...links,
      {
        label: 'New Dropdown Group',
        href: '/gallery',
        children: [
          { label: 'Sub-item 1', href: '/gallery?maison=hermes' },
          { label: 'Sub-item 2', href: '/gallery?maison=chanel' },
        ],
      },
    ]);
    setOpenGroups((prev) => ({ ...prev, [newIdx]: true }));
  };

  const addChildTo = (idx: number) => {
    const target = links[idx];
    const existing = target.children ?? [];
    updateAt(idx, {
      children: [...existing, { label: 'Sub-link', href: '/gallery' }],
    });
    setOpenGroups((prev) => ({ ...prev, [idx]: true }));
  };

  const toggleGroupOpen = (idx: number) => {
    setOpenGroups((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <div
      className={`grid min-w-0 gap-2.5 border border-hairline p-3 ${
        depth === 0 ? 'bg-subtle/40' : 'border-l-2 border-l-[#B47C2E]/60 bg-bg/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-heading">{title}</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={addSingleLink}
            className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-[11px] font-medium text-heading hover:border-rose"
          >
            <Plus className="h-3 w-3" />
            Add Link
          </button>
          {canNestHere && (
            <button
              type="button"
              onClick={addDropdownGroup}
              className="inline-flex h-7 cursor-pointer items-center gap-1 border border-[#122A55]/40 bg-[#122A55]/8 px-2.5 text-[11px] font-medium text-heading hover:border-rose hover:bg-[#122A55] hover:text-white"
            >
              <FolderPlus className="h-3 w-3" />
              Add Dropdown Group
            </button>
          )}
        </div>
      </div>

      {links.length === 0 && <p className="text-xs text-ink-3">No links configured yet.</p>}

      <div className="grid gap-2">
        {links.map((link, idx) => {
          const children = link.children ?? [];
          const hasChildren = children.length > 0;
          const isOpen = openGroups[idx] ?? hasChildren;
          const actionGroup = getLinkActionGroup(link);
          const effectiveModalId =
            link.action === 'open_inquiry' ? 'inquiry' : link.modalId || 'inquiry';
          const effectiveSectionId =
            link.sectionId ||
            (link.href.includes('#') ? link.href.slice(link.href.indexOf('#') + 1) : '') ||
            'featured';

          return (
            <div key={idx} className="grid min-w-0 gap-2 border border-hairline bg-surface p-2.5">
              <div
                className={`grid min-w-0 grid-cols-1 gap-2 ${
                  depth === 0 ? 'xl:grid-cols-[minmax(0,1fr)_140px_minmax(0,1fr)_auto]' : ''
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {hasChildren && (
                    <button
                      type="button"
                      onClick={() => toggleGroupOpen(idx)}
                      title={isOpen ? 'Collapse nested items' : 'Expand nested items'}
                      aria-expanded={isOpen}
                      className="inline-grid h-8 w-6 shrink-0 cursor-pointer place-items-center text-gold-ink hover:text-heading"
                    >
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </button>
                  )}
                  <input
                    type="text"
                    value={link.label}
                    onChange={(e) => updateAt(idx, { label: e.target.value })}
                    placeholder={hasChildren ? 'Dropdown group label' : 'Link label'}
                    aria-label="Link label"
                    className="h-8 w-full border border-control bg-bg px-2.5 text-xs font-medium text-ink focus:border-rose focus:outline-none"
                  />
                </div>

                <select
                  value={actionGroup}
                  onChange={(e) => {
                    const next = e.target.value as 'navigate' | 'scroll_section' | 'open_modal';
                    if (next === 'navigate') {
                      updateAt(idx, {
                        action: undefined,
                        sectionId: undefined,
                        modalId: undefined,
                        href: link.href && !link.href.startsWith('#') ? link.href : '/gallery',
                      });
                    } else if (next === 'scroll_section') {
                      updateAt(idx, {
                        action: 'scroll_section',
                        sectionId: effectiveSectionId,
                        href: `/#${effectiveSectionId}`,
                        modalId: undefined,
                        targetBlank: false,
                      });
                    } else {
                      updateAt(idx, {
                        action: effectiveModalId === 'inquiry' ? 'open_inquiry' : 'open_modal',
                        modalId: effectiveModalId,
                        href: '#modal',
                        sectionId: undefined,
                        targetBlank: false,
                      });
                    }
                  }}
                  aria-label="Link behavior"
                  className="h-8 border border-control bg-bg px-2 text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="navigate">Open Link / URL</option>
                  <option value="scroll_section">Scroll to Section</option>
                  <option value="open_modal">Open Modal</option>
                </select>

                {actionGroup === 'navigate' ? (
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={link.href}
                      onChange={(e) => updateAt(idx, { href: e.target.value })}
                      placeholder={hasChildren ? 'Optional fallback URL' : '/gallery or https://...'}
                      aria-label="Link destination URL"
                      className="h-8 min-w-[120px] flex-1 border border-control bg-bg px-2.5 font-mono text-xs text-ink focus:border-rose focus:outline-none"
                    />
                    <label
                      title="Open in new tab"
                      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 border border-hairline bg-bg px-2 text-[10px] text-ink-2"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(link.targetBlank)}
                        onChange={(e) => updateAt(idx, { targetBlank: e.target.checked || undefined })}
                        className="h-3 w-3 accent-[#B53555]"
                      />
                      New tab
                    </label>
                  </div>
                ) : actionGroup === 'scroll_section' ? (
                  <input
                    type="text"
                    value={effectiveSectionId}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/^#/, '');
                      updateAt(idx, {
                        action: 'scroll_section',
                        sectionId: clean,
                        href: clean ? `/#${clean}` : '#top',
                      });
                    }}
                    placeholder="Section ID (e.g. featured, contact)"
                    aria-label="Target section anchor ID"
                    className="h-8 border border-control bg-bg px-2.5 font-mono text-xs text-ink focus:border-rose focus:outline-none"
                  />
                ) : (
                  <select
                    value={effectiveModalId}
                    onChange={(e) => {
                      const id = e.target.value;
                      updateAt(idx, {
                        action: id === 'inquiry' ? 'open_inquiry' : 'open_modal',
                        modalId: id,
                        href: '#modal',
                      });
                    }}
                    aria-label="Target modal"
                    className="h-8 border border-control bg-bg px-2 text-xs text-ink focus:border-rose focus:outline-none"
                  >
                    <option value="inquiry">Built-in Contact / Inquiry Modal</option>
                    {modals.map((m) => (
                      <option key={m.id} value={m.id}>
                        Modal: {m.name}
                      </option>
                    ))}
                  </select>
                )}

                <div className="flex items-center justify-end gap-0.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, idx - 1)}
                    title="Move up"
                    className="inline-grid h-8 w-7 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === links.length - 1}
                    onClick={() => move(idx, idx + 1)}
                    title="Move down"
                    className="inline-grid h-8 w-7 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAt(idx)}
                    title="Remove item"
                    className="inline-grid h-8 w-7 cursor-pointer place-items-center text-ink-3 hover:bg-error/10 hover:text-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Badge + Dropdown Nesting Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline/60 pt-2">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={link.badge ?? ''}
                    onChange={(e) =>
                      updateAt(idx, { badge: e.target.value || undefined })
                    }
                    placeholder="Optional badge (e.g. New)"
                    aria-label="Optional badge"
                    className="h-7 w-full max-w-44 border border-hairline bg-bg px-2 text-[11px] text-ink focus:border-rose focus:outline-none"
                  />
                  {hasChildren && (
                    <span className="bg-[#122A55]/10 px-2 py-0.5 text-[10px] font-medium text-heading">
                      Dropdown ({children.length})
                    </span>
                  )}
                </div>

                {canNestHere && (
                  <div className="flex items-center gap-2">
                    {hasChildren && (
                      <button
                        type="button"
                        onClick={() => updateAt(idx, { children: undefined })}
                        className="cursor-pointer text-[11px] text-ink-3 hover:text-error"
                      >
                        Clear sub-links
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => addChildTo(idx)}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 border border-hairline bg-subtle px-2 text-[11px] font-medium text-heading hover:border-gold"
                    >
                      <Plus className="h-3 w-3" />
                      Add Sub-Link
                    </button>
                  </div>
                )}
              </div>

              {/* Recursive Nested Dropdown Items */}
              {hasChildren && isOpen && (
                <div className="mt-1 pl-3">
                  <NestedLinkListEditor
                    title={`"${link.label || 'Group'}" Dropdown Items`}
                    links={children}
                    onChange={(nextChildren) =>
                      updateAt(idx, {
                        children: nextChildren.length > 0 ? nextChildren : undefined,
                      })
                    }
                    allowNesting={allowNesting}
                    depth={depth + 1}
                    modals={modals}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
