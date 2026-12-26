import React from 'react';
import type {
  BrandLogoConfig,
  GlobalElementRecord,
  MobileMenuLayoutStyle,
  MobileMenuThemePreset,
  OverrideMode,
  ShellSlotOverride,
} from '../../types/cms';
import { LogoConfigEditor } from './LogoConfigEditor';

interface OverrideControlProps {
  slotLabel: string;
  slot: 'header' | 'footer' | 'menu';
  value: ShellSlotOverride | undefined;
  globalOptions: GlobalElementRecord[];
  onChange: (next: ShellSlotOverride) => void;
}

/**
 * Plain-English per-page override selector for Global Header, Mobile/Side Menu, and Footer.
 * Supports picking a separate global variant AND configuring page-specific logo handling
 * directly on that page without cloning a whole global layout.
 */
export const OverrideControl: React.FC<OverrideControlProps> = ({
  slotLabel,
  slot,
  value,
  globalOptions,
  onChange,
}) => {
  const mode: OverrideMode = value?.mode ?? 'inherit';
  const filtered = globalOptions.filter((g) => g.slot === slot);
  const inline = (value?.inlineConfig ?? {}) as Record<string, unknown>;

  const modes: Array<{ key: OverrideMode; label: string }> = [
    { key: 'inherit', label: 'Use Site Default' },
    { key: 'override', label: 'Custom for This Page' },
    { key: 'hidden', label: 'Hide' },
  ];

  const updateInline = (patch: Record<string, unknown>) => {
    const nextInline = { ...inline, ...patch };
    Object.keys(nextInline).forEach((k) => {
      if (nextInline[k] === undefined) delete nextInline[k];
    });
    onChange({
      mode: 'override',
      globalElementId:
        value?.globalElementId ??
        filtered.find((g) => g.isDefaultForSlot)?.id ??
        filtered[0]?.id,
      inlineConfig: Object.keys(nextInline).length > 0 ? nextInline : undefined,
    });
  };

  return (
    <div className="grid min-w-0 gap-2.5 border border-hairline bg-subtle p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-sans text-xs font-semibold text-heading">{slotLabel}</span>
        <span
          className={`shrink-0 px-2 py-0.5 font-sans text-[10px] font-medium ${
            mode === 'inherit'
              ? 'bg-raised text-ink-2'
              : mode === 'override'
                ? 'bg-[#B53555]/15 text-accent-ink'
                : 'bg-charcoal/15 text-ink-3'
          }`}
        >
          {mode === 'inherit' ? 'Global Default' : mode === 'override' ? 'Page Override' : 'Hidden'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1">
        {modes.map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() =>
              onChange({
                mode: opt.key,
                globalElementId:
                  opt.key === 'override'
                    ? (value?.globalElementId ??
                      filtered.find((g) => !g.isDefaultForSlot)?.id ??
                      filtered[0]?.id)
                    : undefined,
                inlineConfig: opt.key === 'override' ? value?.inlineConfig : undefined,
              })
            }
            className={`min-w-[84px] flex-1 cursor-pointer border px-2 py-1.5 text-center font-sans text-[11px] font-medium leading-tight transition-colors ${
              mode === opt.key
                ? 'border-[#122A55] bg-[#122A55] text-white'
                : 'border-hairline bg-surface text-ink-2 hover:border-gold hover:text-ink'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {mode === 'override' && (
        <div className="grid gap-3 pt-1">
          <div className="grid gap-1">
            <label className="font-sans text-[11px] font-medium text-ink-2">
              Choose {slotLabel} Layout
            </label>
            <select
              value={value?.globalElementId ?? ''}
              onChange={(e) =>
                onChange({
                  mode: 'override',
                  globalElementId: e.target.value,
                  inlineConfig: value?.inlineConfig,
                })
              }
              className="h-9 w-full border border-control bg-surface px-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none"
            >
              {filtered.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} {item.isDefaultForSlot ? '(Site Default)' : ''}
                </option>
              ))}
            </select>
          </div>

          {slot === 'menu' && (
            <div className="grid grid-cols-1 gap-2.5">
              <div className="grid gap-1">
                <label className="font-sans text-[11px] font-medium text-ink-2">
                  Menu Presentation Style
                </label>
                <select
                  value={(inline.layoutStyle as string | undefined) ?? ''}
                  onChange={(e) =>
                    updateInline({
                      layoutStyle: e.target.value
                        ? (e.target.value as MobileMenuLayoutStyle)
                        : undefined,
                    })
                  }
                  className="h-9 w-full border border-control bg-surface px-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="">Inherit from Chosen Menu</option>
                  <option value="fullscreen">Full-Screen Editorial Modal</option>
                  <option value="drawer_right">Right Slide-Over Side Drawer</option>
                  <option value="drawer_left">Left Slide-Over Side Drawer</option>
                </select>
              </div>
              <div className="grid gap-1">
                <label className="font-sans text-[11px] font-medium text-ink-2">
                  Menu Surface Theme
                </label>
                <select
                  value={(inline.themePreset as string | undefined) ?? ''}
                  onChange={(e) =>
                    updateInline({
                      themePreset: e.target.value
                        ? (e.target.value as MobileMenuThemePreset)
                        : undefined,
                    })
                  }
                  className="h-9 w-full border border-control bg-surface px-2.5 font-sans text-xs text-ink focus:border-rose focus:outline-none"
                >
                  <option value="">Inherit from Chosen Menu</option>
                  <option value="navy">Midnight Navy</option>
                  <option value="obsidian">Obsidian Leather</option>
                  <option value="ivory">Ivory Parchment</option>
                </select>
              </div>
            </div>
          )}

          {/* Page-specific custom logo handling override */}
          <LogoConfigEditor
            slot={slot}
            value={inline.logo as BrandLogoConfig | undefined}
            onChange={(logo) => updateInline({ logo })}
            allowInherit
            compact
          />
        </div>
      )}
    </div>
  );
};
