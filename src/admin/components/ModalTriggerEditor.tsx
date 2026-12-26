import React, { useEffect, useState } from 'react';
import { BellRing, Clock, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type {
  GlobalElementRecord,
  ModalPageScope,
  ModalTriggerDevice,
  ModalTriggerFrequency,
  ModalTriggerRule,
  ModalTriggerType,
  PageRecord,
} from '../../types/cms';
import {
  MODAL_DEVICE_OPTIONS,
  MODAL_FREQUENCY_OPTIONS,
  MODAL_TRIGGER_TYPE_OPTIONS,
  createDefaultModalTriggerRule,
  describeModalTrigger,
  normalizeTriggerRule,
  shortTriggerBadge,
} from '../../utils/modalTriggers';
import { adminApiProvider } from '../providers/adminApiProvider';

const COMMON_ANCHORS = ['top', 'about', 'collections', 'featured', 'editorial', 'contact', 'form'];

interface ModalTriggerRuleEditorProps {
  value: ModalTriggerRule | undefined;
  onChange: (next: ModalTriggerRule) => void;
  /** 'global' shows page-targeting controls; 'page' shows modal selector & current page anchors */
  scope: 'global' | 'page';
  modals?: GlobalElementRecord[];
  pageAnchorIds?: string[];
  compact?: boolean;
}

export const ModalTriggerRuleEditor: React.FC<ModalTriggerRuleEditorProps> = ({
  value,
  onChange,
  scope,
  modals = [],
  pageAnchorIds = [],
  compact = false,
}) => {
  const rule = normalizeTriggerRule(value);
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [customPathInput, setCustomPathInput] = useState('');

  useEffect(() => {
    if (scope !== 'global') return;
    let active = true;
    void adminApiProvider
      .listAllPages()
      .then((list) => {
        if (active) setPages(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [scope]);

  const patch = (partial: Partial<ModalTriggerRule>) => {
    onChange({ ...rule, ...partial });
  };

  const activeMeta =
    MODAL_TRIGGER_TYPE_OPTIONS.find((opt) => opt.value === rule.triggerType) ??
    MODAL_TRIGGER_TYPE_OPTIONS[0];

  const availableAnchors = Array.from(
    new Set([...pageAnchorIds.map((a) => a.replace(/^#/, '')), ...COMMON_ANCHORS].filter(Boolean))
  );

  const targetPages = rule.targetPages ?? [];

  const toggleTargetPage = (slug: string) => {
    const exists = targetPages.includes(slug);
    patch({
      targetPages: exists ? targetPages.filter((p) => p !== slug) : [...targetPages, slug],
    });
  };

  const addCustomTargetPath = () => {
    const raw = customPathInput.trim();
    if (!raw) return;
    const normalized = raw.startsWith('/') ? raw : `/${raw}`;
    if (!targetPages.includes(normalized)) {
      patch({ targetPages: [...targetPages, normalized] });
    }
    setCustomPathInput('');
  };

  return (
    <div className={`grid min-w-0 gap-3.5 ${compact ? '' : 'border border-hairline bg-subtle/50 p-4'}`}>
      {scope === 'global' && (
        <label className="flex cursor-pointer items-center justify-between gap-3 border border-hairline bg-surface px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 font-semibold text-heading">
            <BellRing className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
            Enable automatic trigger on the storefront
          </span>
          <input
            type="checkbox"
            checked={rule.enabled}
            onChange={(e) =>
              patch({
                enabled: e.target.checked,
                triggerType:
                  rule.triggerType === 'manual' ? 'time_delay' : rule.triggerType,
              })
            }
            className="h-4 w-4 accent-[#B53555]"
          />
        </label>
      )}

      {scope === 'page' && (
        <div className="grid gap-1.5">
          <label className="text-[11px] font-medium text-heading">Modal to Open</label>
          <select
            value={rule.modalId ?? 'inquiry'}
            onChange={(e) => patch({ modalId: e.target.value })}
            className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
          >
            <option value="inquiry">Built-in Contact / Inquiry Modal</option>
            {modals.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {(scope === 'page' || rule.enabled) && (
        <>
          {/* Trigger Behavior Selector */}
          <div className="grid gap-1.5">
            <label className="text-[11px] font-medium text-heading">Trigger Behavior</label>
            <select
              value={rule.triggerType === 'manual' ? 'time_delay' : rule.triggerType}
              onChange={(e) => patch({ triggerType: e.target.value as ModalTriggerType })}
              className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
            >
              {MODAL_TRIGGER_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-ink-3">{activeMeta.hint}</p>
          </div>

          {/* Behavior-specific parameters */}
          {rule.triggerType === 'time_delay' && (
            <div className="grid gap-2 border border-hairline bg-surface p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-heading">
                  <Clock className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                  Delay Before Opening (seconds)
                </label>
                <div className="flex gap-1">
                  {[3, 5, 10, 20].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => patch({ delaySeconds: sec })}
                      className={`h-6 cursor-pointer border px-2 font-mono text-[10px] ${
                        Number(rule.delaySeconds ?? 5) === sec
                          ? 'border-[#122A55] bg-[#122A55] text-white'
                          : 'border-hairline bg-subtle text-ink-2 hover:border-gold'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min={1}
                max={300}
                step={1}
                value={rule.delaySeconds ?? 5}
                onChange={(e) => patch({ delaySeconds: Math.max(1, Number(e.target.value) || 1) })}
                className="h-9 border border-control bg-bg px-2.5 font-mono text-xs text-ink focus:border-rose focus:outline-none"
              />
            </div>
          )}

          {rule.triggerType === 'scroll_depth' && (
            <div className="grid gap-3 border border-hairline bg-surface p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-heading">
                  Trigger at Scroll Depth (%)
                </label>
                <div className="flex gap-1">
                  {[25, 50, 75].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => patch({ scrollPercent: pct })}
                      className={`h-6 cursor-pointer border px-2 font-mono text-[10px] ${
                        Number(rule.scrollPercent ?? 45) === pct
                          ? 'border-[#122A55] bg-[#122A55] text-white'
                          : 'border-hairline bg-subtle text-ink-2 hover:border-gold'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={5}
                  value={rule.scrollPercent ?? 45}
                  onChange={(e) => patch({ scrollPercent: Number(e.target.value) })}
                  className="flex-1 accent-[#B53555]"
                />
                <span className="w-11 text-right font-mono text-xs font-semibold text-heading">
                  {rule.scrollPercent ?? 45}%
                </span>
              </div>
              <div className="grid gap-1">
                <label className="text-[11px] text-ink-2">
                  Minimum seconds on page before scroll trigger arms
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={rule.minTimeOnPageSeconds ?? 2}
                  onChange={(e) =>
                    patch({ minTimeOnPageSeconds: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="h-8 border border-control bg-bg px-2.5 font-mono text-xs text-ink"
                />
              </div>
            </div>
          )}

          {rule.triggerType === 'scroll_section' && (
            <div className="grid gap-2.5 border border-hairline bg-surface p-3">
              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-heading">
                  Target Section Anchor ID (without #)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <input
                    type="text"
                    value={rule.sectionId ?? ''}
                    onChange={(e) =>
                      patch({ sectionId: e.target.value.replace(/^#/, '').trim() })
                    }
                    placeholder="featured"
                    className="h-8 min-w-[120px] flex-1 border border-control bg-bg px-2.5 font-mono text-xs text-ink focus:border-rose focus:outline-none"
                  />
                  <select
                    aria-label="Pick section anchor"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) patch({ sectionId: e.target.value });
                    }}
                    className="h-8 shrink-0 border border-control bg-bg px-2 text-xs text-ink"
                  >
                    <option value="">Pick…</option>
                    {availableAnchors.map((id) => (
                      <option key={id} value={id}>
                        #{id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid gap-1">
                <label className="text-[11px] text-ink-2">
                  Minimum seconds on page before arming
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={rule.minTimeOnPageSeconds ?? 1}
                  onChange={(e) =>
                    patch({ minTimeOnPageSeconds: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="h-8 border border-control bg-bg px-2.5 font-mono text-xs text-ink"
                />
              </div>
            </div>
          )}

          {rule.triggerType === 'exit_intent' && (
            <div className="grid gap-1.5 border border-hairline bg-surface p-3">
              <label className="text-[11px] font-medium text-heading">
                Minimum Seconds on Page Before Exit Intent Arms
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={rule.minTimeOnPageSeconds ?? 2}
                onChange={(e) =>
                  patch({ minTimeOnPageSeconds: Math.max(0, Number(e.target.value) || 0) })
                }
                className="h-8 border border-control bg-bg px-2.5 font-mono text-xs text-ink"
              />
              <p className="text-[11px] text-ink-3">
                Fires once when the visitor moves their pointer above the top edge of the viewport.
              </p>
            </div>
          )}

          {rule.triggerType === 'inactivity' && (
            <div className="grid gap-2 border border-hairline bg-surface p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-medium text-heading">
                  Idle Duration (seconds)
                </label>
                <div className="flex gap-1">
                  {[15, 30, 60].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => patch({ delaySeconds: sec })}
                      className={`h-6 cursor-pointer border px-2 font-mono text-[10px] ${
                        Number(rule.delaySeconds ?? 20) === sec
                          ? 'border-[#122A55] bg-[#122A55] text-white'
                          : 'border-hairline bg-subtle text-ink-2 hover:border-gold'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                min={2}
                max={300}
                value={rule.delaySeconds ?? 20}
                onChange={(e) => patch({ delaySeconds: Math.max(2, Number(e.target.value) || 2) })}
                className="h-8 border border-control bg-bg px-2.5 font-mono text-xs text-ink"
              />
            </div>
          )}

          {rule.triggerType === 'page_load' && (
            <div className="grid gap-1.5 border border-hairline bg-surface p-3">
              <label className="text-[11px] font-medium text-heading">
                Settle Delay After Load (seconds)
              </label>
              <input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={rule.delaySeconds ?? 0.4}
                onChange={(e) => patch({ delaySeconds: Math.max(0, Number(e.target.value) || 0) })}
                className="h-8 border border-control bg-bg px-2.5 font-mono text-xs text-ink"
              />
            </div>
          )}

          {/* Frequency & Device */}
          <div className={`grid grid-cols-1 gap-3 ${scope === 'global' ? 'sm:grid-cols-2' : ''}`}>
            <div className="grid gap-1">
              <label className="text-[11px] font-medium text-heading">How Often to Show</label>
              <select
                value={rule.frequency ?? 'once_session'}
                onChange={(e) => patch({ frequency: e.target.value as ModalTriggerFrequency })}
                className="h-9 border border-control bg-surface px-2.5 text-xs text-ink"
              >
                {MODAL_FREQUENCY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1">
              <label className="text-[11px] font-medium text-heading">Device Target</label>
              <select
                value={rule.device ?? 'all'}
                onChange={(e) => patch({ device: e.target.value as ModalTriggerDevice })}
                className="h-9 border border-control bg-surface px-2.5 text-xs text-ink"
              >
                {MODAL_DEVICE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {rule.frequency === 'once_days' && (
            <div className="grid gap-1">
              <label className="text-[11px] font-medium text-heading">
                Cooldown Window (days before showing again)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={rule.cooldownDays ?? 7}
                onChange={(e) =>
                  patch({ cooldownDays: Math.max(1, Number(e.target.value) || 1) })
                }
                className="h-8 border border-control bg-surface px-2.5 font-mono text-xs text-ink"
              />
            </div>
          )}

          {/* Global Page Targeting */}
          {scope === 'global' && (
            <div className="grid gap-2.5 border border-hairline bg-surface p-3">
              <div className="grid gap-1">
                <label className="text-[11px] font-medium text-heading">
                  Where Should This Trigger Run?
                </label>
                <select
                  value={rule.pageScope ?? 'all'}
                  onChange={(e) => patch({ pageScope: e.target.value as ModalPageScope })}
                  className="h-9 border border-control bg-bg px-2.5 text-xs text-ink"
                >
                  <option value="all">All published pages</option>
                  <option value="include">Only on specific pages</option>
                  <option value="exclude">All pages except selected pages</option>
                </select>
              </div>

              {(rule.pageScope === 'include' || rule.pageScope === 'exclude') && (
                <div className="grid gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {pages.map((p) => {
                      const active = targetPages.includes(p.slug);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleTargetPage(p.slug)}
                          className={`inline-flex h-7 cursor-pointer items-center gap-1.5 border px-2 text-[11px] transition-colors ${
                            active
                              ? 'border-[#122A55] bg-[#122A55] text-white'
                              : 'border-hairline bg-subtle text-ink-2 hover:border-gold hover:text-heading'
                          }`}
                        >
                          <span>{p.name}</span>
                          <code className="font-mono text-[10px] opacity-80">{p.slug}</code>
                        </button>
                      );
                    })}
                  </div>

                  {targetPages.filter((t) => !pages.some((p) => p.slug === t)).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {targetPages
                        .filter((t) => !pages.some((p) => p.slug === t))
                        .map((customSlug) => (
                          <span
                            key={customSlug}
                            className="inline-flex items-center gap-1 border border-[#B53555]/40 bg-[#B53555]/10 px-2 py-0.5 font-mono text-[10px] text-accent-ink"
                          >
                            {customSlug}
                            <button
                              type="button"
                              aria-label={`Remove ${customSlug}`}
                              onClick={() => toggleTargetPage(customSlug)}
                              className="cursor-pointer hover:text-error"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    <input
                      type="text"
                      value={customPathInput}
                      onChange={(e) => setCustomPathInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomTargetPath();
                        }
                      }}
                      placeholder="Add custom path or pattern (e.g. /product/* or /testpage/:slug)"
                      className="h-8 min-w-[180px] flex-1 border border-control bg-bg px-2.5 font-mono text-[11px] text-ink focus:border-rose focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addCustomTargetPath}
                      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 border border-control bg-subtle px-2.5 text-[11px] font-medium text-heading hover:border-gold"
                    >
                      <Plus className="h-3 w-3" />
                      Add
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Plain-English Live Summary */}
      <div className="flex items-start gap-2 border border-gold/40 bg-surface px-3 py-2 text-[11px] text-ink-2">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-ink" aria-hidden="true" />
        <span>{describeModalTrigger(rule, scope === 'page')}</span>
      </div>
    </div>
  );
};

interface PageModalTriggersPanelProps {
  disableGlobalModalTriggers: boolean;
  onToggleDisableGlobal: (disabled: boolean) => void;
  triggers: ModalTriggerRule[];
  onChangeTriggers: (next: ModalTriggerRule[]) => void;
  modals: GlobalElementRecord[];
  pageAnchorIds?: string[];
}

/**
 * Page-specific modal trigger panel displayed in Page Editor → Page Settings → Overrides.
 */
export const PageModalTriggersPanel: React.FC<PageModalTriggersPanelProps> = ({
  disableGlobalModalTriggers,
  onToggleDisableGlobal,
  triggers,
  onChangeTriggers,
  modals,
  pageAnchorIds = [],
}) => {
  const addRule = () => {
    const firstModalId = modals[0]?.id ?? 'inquiry';
    onChangeTriggers([
      ...triggers,
      createDefaultModalTriggerRule({
        enabled: true,
        modalId: firstModalId,
        triggerType: 'time_delay',
        delaySeconds: 5,
        frequency: 'once_session',
      }),
    ]);
  };

  const updateRule = (idx: number, next: ModalTriggerRule) => {
    onChangeTriggers(triggers.map((item, i) => (i === idx ? next : item)));
  };

  const removeRule = (idx: number) => {
    onChangeTriggers(triggers.filter((_, i) => i !== idx));
  };

  return (
    <div className="grid min-w-0 gap-3 border border-hairline bg-subtle p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading">
          <BellRing className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
          Page Modal Triggers
        </span>
        <button
          type="button"
          onClick={addRule}
          className="inline-flex h-7 cursor-pointer items-center gap-1 bg-[#122A55] px-2.5 text-[11px] font-medium text-white hover:bg-[#B53555]"
        >
          <Plus className="h-3 w-3" aria-hidden="true" />
          Add Page Trigger
        </button>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-2 border border-hairline bg-surface px-3 py-2 text-[11px]">
        <span className="font-medium text-heading">
          Disable site-wide auto-popups on this page
        </span>
        <input
          type="checkbox"
          checked={disableGlobalModalTriggers}
          onChange={(e) => onToggleDisableGlobal(e.target.checked)}
          className="h-4 w-4 accent-[#B53555]"
        />
      </label>

      {triggers.length === 0 ? (
        <p className="text-[11px] leading-relaxed text-ink-3">
          No page-specific popup triggers yet. Add one to open a modal on this page after a timed
          delay, scroll depth, section view, exit intent, or inactivity.
        </p>
      ) : (
        <div className="grid gap-3">
          {triggers.map((rule, idx) => {
            const badge = shortTriggerBadge(rule);
            return (
              <div
                key={rule.id ?? idx}
                className="grid gap-3 border border-hairline bg-surface p-3"
              >
                <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-heading">
                    <input
                      type="checkbox"
                      checked={Boolean(rule.enabled)}
                      onChange={(e) => updateRule(idx, { ...rule, enabled: e.target.checked })}
                      className="h-3.5 w-3.5 accent-[#B53555]"
                    />
                    <span>Trigger #{idx + 1}</span>
                    {badge && (
                      <span className="bg-[#B47C2E]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-gold-ink">
                        {badge}
                      </span>
                    )}
                  </label>
                  <button
                    type="button"
                    onClick={() => removeRule(idx)}
                    aria-label={`Remove trigger ${idx + 1}`}
                    className="inline-grid h-7 w-7 cursor-pointer place-items-center text-ink-3 hover:text-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <ModalTriggerRuleEditor
                  scope="page"
                  compact
                  value={rule}
                  modals={modals}
                  pageAnchorIds={pageAnchorIds}
                  onChange={(next) => updateRule(idx, next)}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
