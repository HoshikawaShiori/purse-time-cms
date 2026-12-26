import React, { useEffect, useState } from 'react';
import { ExternalLink, Hash, Layers, Link2 } from 'lucide-react';
import type { GlobalElementRecord } from '../../types/cms';
import type { ActionBehavior } from '../../types/site';
import { adminApiProvider } from '../providers/adminApiProvider';

const COMMON_SECTIONS: Array<{ id: string; label: string }> = [
  { id: 'top', label: 'Top of page (#top)' },
  { id: 'about', label: 'About section (#about)' },
  { id: 'collections', label: 'Collections / Brands (#collections)' },
  { id: 'featured', label: 'Featured Handbags (#featured)' },
  { id: 'editorial', label: 'Editorial split (#editorial)' },
  { id: 'contact', label: 'Contact banner (#contact)' },
  { id: 'form', label: 'Form block (#form)' },
];

export interface ActionValue {
  action?: ActionBehavior | 'link';
  href?: string;
  targetBlank?: boolean;
  sectionId?: string;
  modalId?: string;
}

interface ActionSettingsEditorProps {
  title?: string;
  value: ActionValue;
  onChange: (next: ActionValue) => void;
  /** Optional list of modals if parent already fetched them */
  modals?: GlobalElementRecord[];
  /** Optional list of anchor IDs currently on the page being edited */
  pageAnchorIds?: string[];
  compact?: boolean;
}

function normalizeActionChoice(action?: ActionBehavior | 'link'): 'navigate' | 'scroll_section' | 'open_modal' {
  if (action === 'open_modal' || action === 'open_inquiry') return 'open_modal';
  if (action === 'scroll_section') return 'scroll_section';
  return 'navigate';
}

/**
 * Shared visual button/link action configurator supporting:
 * 1. Open Page / URL (internal path or external URL + New Tab toggle)
 * 2. Scroll to Section (pick a page anchor ID or enter custom #anchor)
 * 3. Open Modal (Built-in Contact / Inquiry Modal OR any CMS Modal created under Website → Modals)
 */
export const ActionSettingsEditor: React.FC<ActionSettingsEditorProps> = ({
  title = 'Button / Link Action',
  value,
  onChange,
  modals: modalsProp,
  pageAnchorIds,
  compact = false,
}) => {
  const [fetchedModals, setFetchedModals] = useState<GlobalElementRecord[]>([]);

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
  const mode = normalizeActionChoice(value.action);
  const effectiveModalId =
    value.action === 'open_inquiry'
      ? 'inquiry'
      : value.modalId || 'inquiry';
  const effectiveSectionId =
    value.sectionId ||
    (value.href?.includes('#') ? value.href.slice(value.href.indexOf('#') + 1) : '') ||
    'featured';

  const anchorOptions = React.useMemo(() => {
    const map = new Map<string, string>();
    (pageAnchorIds ?? []).forEach((id) => {
      const clean = id.replace(/^#/, '').trim();
      if (clean) map.set(clean, `This page: #${clean}`);
    });
    COMMON_SECTIONS.forEach((s) => {
      if (!map.has(s.id)) map.set(s.id, s.label);
    });
    return Array.from(map.entries());
  }, [pageAnchorIds]);

  const selectMode = (nextMode: 'navigate' | 'scroll_section' | 'open_modal') => {
    if (nextMode === 'navigate') {
      onChange({
        ...value,
        action: 'navigate',
        href: value.href && !value.href.startsWith('#') ? value.href : '/gallery',
        sectionId: undefined,
        modalId: undefined,
      });
    } else if (nextMode === 'scroll_section') {
      onChange({
        ...value,
        action: 'scroll_section',
        sectionId: effectiveSectionId,
        href: `/#${effectiveSectionId}`,
        modalId: undefined,
        targetBlank: false,
      });
    } else {
      const nextModal = effectiveModalId || 'inquiry';
      onChange({
        ...value,
        action: nextModal === 'inquiry' ? 'open_inquiry' : 'open_modal',
        modalId: nextModal,
        href: '#modal',
        sectionId: undefined,
        targetBlank: false,
      });
    }
  };

  return (
    <div className={`grid min-w-0 gap-2.5 border border-hairline bg-subtle ${compact ? 'p-2.5' : 'p-3.5'}`}>
      {title && <span className="font-sans text-xs font-semibold text-heading">{title}</span>}

      {/* 3-Way Behavior Selector */}
      <div className="flex flex-wrap gap-1 border border-hairline bg-surface p-0.5 text-[11px]">
        {(
          [
            ['navigate', Link2, 'Open Link'],
            ['scroll_section', Hash, 'Section'],
            ['open_modal', Layers, 'Open Modal'],
          ] as const
        ).map(([key, Icon, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => selectMode(key)}
            className={`inline-flex min-h-7 min-w-[82px] flex-1 cursor-pointer items-center justify-center gap-1 px-2 py-1 font-medium transition-colors ${
              mode === key
                ? 'bg-[#122A55] text-white'
                : 'text-ink-2 hover:text-heading'
            }`}
          >
            <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {mode === 'navigate' && (
        <div className="grid gap-2">
          <input
            type="text"
            aria-label="Destination URL"
            value={value.href ?? ''}
            onChange={(e) => onChange({ ...value, action: 'navigate', href: e.target.value })}
            placeholder="/gallery, /about, or https://..."
            className="h-8 w-full border border-control bg-surface px-2.5 font-mono text-xs text-ink focus:border-rose focus:outline-none"
          />
          <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] text-ink-2">
            <input
              type="checkbox"
              checked={Boolean(value.targetBlank)}
              onChange={(e) =>
                onChange({ ...value, action: 'navigate', targetBlank: e.target.checked })
              }
              className="h-3.5 w-3.5 accent-[#B53555]"
            />
            <ExternalLink className="h-3 w-3 text-ink-3" aria-hidden="true" />
            Open link in a new tab
          </label>
        </div>
      )}

      {mode === 'scroll_section' && (
        <div className="grid gap-2">
          <select
            aria-label="Choose section anchor"
            value={
              anchorOptions.some(([id]) => id === effectiveSectionId)
                ? effectiveSectionId
                : '__custom__'
            }
            onChange={(e) => {
              if (e.target.value !== '__custom__') {
                onChange({
                  ...value,
                  action: 'scroll_section',
                  sectionId: e.target.value,
                  href: `/#${e.target.value}`,
                });
              }
            }}
            className="h-8 w-full border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
          >
            {anchorOptions.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
            <option value="__custom__">Custom section ID…</option>
          </select>
          <input
            type="text"
            aria-label="Section anchor ID"
            value={effectiveSectionId}
            onChange={(e) => {
              const clean = e.target.value.replace(/^#/, '');
              onChange({
                ...value,
                action: 'scroll_section',
                sectionId: clean,
                href: clean ? `/#${clean}` : '#top',
              });
            }}
            placeholder="e.g. featured, contact, about"
            className="h-8 w-full border border-control bg-surface px-2.5 font-mono text-xs text-ink focus:border-rose focus:outline-none"
          />
        </div>
      )}

      {mode === 'open_modal' && (
        <div className="grid gap-1.5">
          <select
            aria-label="Target modal"
            value={effectiveModalId}
            onChange={(e) => {
              const id = e.target.value;
              onChange({
                ...value,
                action: id === 'inquiry' ? 'open_inquiry' : 'open_modal',
                modalId: id,
                href: '#modal',
              });
            }}
            className="h-8 w-full border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
          >
            <option value="inquiry">Built-in Contact / Inquiry Modal</option>
            {modals.length > 0 && (
              <optgroup label="Managed Modals (Website → Modals)">
                {modals.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
          <p className="text-[10px] text-ink-3">
            Manage or create new popups under <strong>Website → Modals</strong>.
          </p>
        </div>
      )}
    </div>
  );
};
