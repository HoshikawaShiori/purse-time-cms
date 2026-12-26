import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Code2, FileText, Layers, Moon, Plus, Sparkles, Sun, X } from 'lucide-react';
import { ScopedElementFrame } from '../../components/common/ScopedElementFrame';
import { SectionWithHtmlOverride } from '../../components/common/SectionWithHtmlOverride';
import { isRegisteredComponentKey } from '../../registry/sectionRegistry';
import type {
  ElementPreset,
  ElementThemeOverride,
  ElementTypeDefinition,
  GlobalElementRecord,
  ProductDataSourceConfig,
  SingleProductDataSourceConfig,
} from '../../types/cms';
import { CUSTOM_ELEMENT_STARTERS } from '../../utils/customTemplateEngine';
import { adminApiProvider } from '../providers/adminApiProvider';
import { BlueprintHtmlEditor } from './BlueprintHtmlEditor';
import { CustomCssEditor } from './CustomCssEditor';
import { CustomElementInspector } from './CustomElementInspector';
import { ElementThemeEditor } from './ElementThemeEditor';
import { ProductQueryBuilder } from './ProductQueryBuilder';
import { SingleProductSourceEditor } from './SingleProductSourceEditor';
import {
  DualThemePreviewStage,
  PreviewThemeToggle,
  PreviewViewportToggle,
  type PreviewThemeMode,
  type PreviewViewport,
} from './ResponsivePreviewFrame';
import { SchemaFieldRenderer } from './SchemaFieldRenderer';

interface ElementPickerModalProps {
  open: boolean;
  onClose: () => void;
  elementTypes: ElementTypeDefinition[];
  presets: ElementPreset[];
  globalElements: GlobalElementRecord[];
  onSelectType: (def: ElementTypeDefinition) => void;
  onSelectPreset: (preset: ElementPreset) => void;
  onSelectGlobal: (glob: GlobalElementRecord) => void;
  onCreatedPreset: (preset: ElementPreset) => void;
  onCreatedGlobal: (glob: GlobalElementRecord) => void;
}

const DYNAMIC_PRODUCT_KEYS = new Set([
  'featured_carousel',
  'catalog_gallery',
  'product_detail',
  'new_arrivals_grid',
]);
const SINGLE_PRODUCT_KEYS = new Set(['spotlight_piece']);

/** Renders a dynamically fit-scaled preview thumbnail of any registered CMS section component */
const MiniSectionPreview: React.FC<{
  previewId: string;
  componentKey: string;
  content: Record<string, unknown>;
  settings: Record<string, unknown>;
  themeMode: 'light' | 'dark';
}> = ({ previewId, componentKey, content, settings, themeMode }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.32);

  useEffect(() => {
    if (typeof window === 'undefined' || !wrapRef.current) return;
    const el = wrapRef.current;
    let rafId = 0;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) {
        const nextScale = Math.min(1, Math.max(100, w) / 1200);
        setScale((prev) => (Math.abs(nextScale - prev) >= 0.005 ? nextScale : prev));
      }
    };
    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };
    update();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', schedule);
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('resize', schedule);
      };
    }
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  if (!isRegisteredComponentKey(componentKey)) {
    return (
      <div className="flex h-40 items-center justify-center bg-subtle text-xs text-ink-3">
        Preview unavailable
      </div>
    );
  }
  const customCss = typeof settings.customCss === 'string' ? settings.customCss : undefined;
  const themeOverride =
    settings.themeOverride && typeof settings.themeOverride === 'object'
      ? (settings.themeOverride as ElementThemeOverride)
      : undefined;
  return (
    <div
      ref={wrapRef}
      data-theme={themeMode}
      style={{ colorScheme: themeMode }}
      className="relative h-48 w-full overflow-hidden border-b border-hairline bg-bg text-ink"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none origin-top-left font-serif"
        style={{
          width: '1200px',
          transform: `scale(${scale})`,
        }}
      >
        <ScopedElementFrame
          instanceId={previewId}
          customCss={customCss}
          themeOverride={themeOverride}
        >
          <SectionWithHtmlOverride
            componentKey={componentKey}
            instanceId={previewId}
            content={content}
            settings={settings}
          />
        </ScopedElementFrame>
      </div>
    </div>
  );
};

function createInitialCustomConfig() {
  const starter =
    CUSTOM_ELEMENT_STARTERS.find((s) => s.mode === 'collection') ?? CUSTOM_ELEMENT_STARTERS[0];
  return {
    content: {
      title: starter.title,
      htmlTemplate: starter.htmlTemplate,
      emptyHtml: '<p class="custom-empty">No matching listings found.</p>',
    } as Record<string, unknown>,
    settings: {
      dataSourceMode: starter.mode,
      customCss: starter.customCss,
      enablePagination: true,
      pageSize: 6,
      dataSource: {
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
      } satisfies ProductDataSourceConfig,
    } as Record<string, unknown>,
  };
}

/**
 * Large modal for choosing showroom elements with live visual previews,
 * plus an integrated Full Custom Element Builder supporting Data Sources
 * (Static | Pull Listings Collection | Specific Listing), HTML templates, and Scoped CSS.
 */
export const ElementPickerModal: React.FC<ElementPickerModalProps> = ({
  open,
  onClose,
  elementTypes,
  presets,
  globalElements,
  onSelectType,
  onSelectPreset,
  onSelectGlobal,
  onCreatedPreset,
  onCreatedGlobal,
}) => {
  const [tab, setTab] = useState<'library' | 'global' | 'presets' | 'builder'>('library');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'hero' | 'editorial' | 'navigation' | 'catalog' | 'conversion'
  >('all');
  const [thumbTheme, setThumbTheme] = useState<'light' | 'dark'>('light');
  const [builderViewport, setBuilderViewport] = useState<PreviewViewport>('desktop');
  const [builderTheme, setBuilderTheme] = useState<PreviewThemeMode>('both');

  /* Element Builder state */
  const [builderMode, setBuilderMode] = useState<'custom' | 'blueprint'>('custom');
  const [builderStep, setBuilderStep] = useState<'setup' | 'html' | 'style'>('setup');
  const [builderName, setBuilderName] = useState('');
  const [builderDesc, setBuilderDesc] = useState('');
  const [builderScope, setBuilderScope] = useState<'preset' | 'global'>('preset');

  /* Full Custom Element state */
  const initialCustom = useMemo(() => createInitialCustomConfig(), []);
  const [customContent, setCustomContent] = useState<Record<string, unknown>>(
    initialCustom.content
  );
  const [customSettings, setCustomSettings] = useState<Record<string, unknown>>(
    initialCustom.settings
  );

  /* Existing Showroom Blueprint customization state */
  const blueprintTypes = useMemo(
    () => elementTypes.filter((t) => t.componentKey !== 'custom_element'),
    [elementTypes]
  );
  const [builderBaseKey, setBuilderBaseKey] = useState<string>(
    blueprintTypes[0]?.componentKey ?? 'editorial_split'
  );
  const [builderContent, setBuilderContent] = useState<Record<string, unknown>>({});
  const [builderSettings, setBuilderSettings] = useState<Record<string, unknown>>({});
  const [savingBuilder, setSavingBuilder] = useState(false);

  const builderBaseDef = useMemo(
    () => blueprintTypes.find((t) => t.componentKey === builderBaseKey) ?? blueprintTypes[0] ?? null,
    [blueprintTypes, builderBaseKey]
  );

  const customTypeDef = useMemo(
    () => elementTypes.find((t) => t.componentKey === 'custom_element') ?? null,
    [elementTypes]
  );

  const initBuilderForKey = (key: string, suggestedName?: string) => {
    setBuilderBaseKey(key);
    const def = blueprintTypes.find((t) => t.componentKey === key);
    if (def) {
      setBuilderContent(JSON.parse(JSON.stringify(def.defaultConfig.content)));
      setBuilderSettings(JSON.parse(JSON.stringify(def.defaultConfig.settings)));
      if (suggestedName) {
        setBuilderName(suggestedName);
      } else if (!builderName.trim()) {
        setBuilderName(`Custom ${def.name}`);
      }
    }
  };

  const openQuickFormBuilder = () => {
    const hasFormDef = blueprintTypes.some((t) => t.componentKey === 'custom_form');
    if (hasFormDef) {
      setBuilderMode('blueprint');
      initBuilderForKey('custom_form', 'Contact Form');
    } else {
      const formStarter = CUSTOM_ELEMENT_STARTERS.find((s) => s.id === 'starter-static-form');
      setBuilderMode('custom');
      if (formStarter) {
        setCustomContent({
          title: formStarter.title,
          htmlTemplate: formStarter.htmlTemplate,
          emptyHtml: '',
        });
        setCustomSettings({
          dataSourceMode: 'none',
          customCss: formStarter.customCss,
        });
        setBuilderName('Contact Form');
      }
    }
    setBuilderStep('setup');
    setTab('builder');
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: elementTypes.length,
      hero: 0,
      editorial: 0,
      navigation: 0,
      catalog: 0,
      conversion: 0,
    };
    elementTypes.forEach((t) => {
      if (t.category in counts) counts[t.category] += 1;
    });
    return counts;
  }, [elementTypes]);

  if (!open) return null;

  const filteredTypes = elementTypes.filter((t) => {
    if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
    return `${t.name} ${t.category} ${t.description}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });

  const globalSections = globalElements.filter((g) => g.slot === 'section');

  const handleSaveCustomElement = async (e: React.FormEvent) => {
    e.preventDefault();
    const isCustom = builderMode === 'custom';
    const resolvedName =
      builderName.trim() ||
      (isCustom
        ? String(customContent.title || 'Custom Element')
        : `Custom ${builderBaseDef?.name ?? 'Section'}`);
    setSavingBuilder(true);
    try {
      const componentKey = isCustom
        ? 'custom_element'
        : (builderBaseDef?.componentKey ?? 'custom_element');
      const elementTypeId = isCustom
        ? (customTypeDef?.id ?? 'el-type-custom-element')
        : (builderBaseDef?.id ?? 'el-type-editorial-split');

      const mergedContent = isCustom
        ? customContent
        : Object.keys(builderContent).length > 0
          ? builderContent
          : JSON.parse(JSON.stringify(builderBaseDef?.defaultConfig.content ?? {}));

      const mergedSettings = isCustom
        ? customSettings
        : Object.keys(builderSettings).length > 0
          ? builderSettings
          : JSON.parse(JSON.stringify(builderBaseDef?.defaultConfig.settings ?? {}));

      if (builderScope === 'global') {
        const now = new Date().toISOString();
        const created = await adminApiProvider.saveGlobalElement({
          id: `glob-sec-${Date.now().toString(36)}`,
          name: resolvedName,
          slot: 'section',
          componentKey,
          content: mergedContent,
          settings: mergedSettings,
          createdAt: now,
          updatedAt: now,
        });
        onCreatedGlobal(created);
        onSelectGlobal(created);
      } else {
        const created = await adminApiProvider.createElementPreset({
          elementTypeId,
          componentKey,
          name: resolvedName,
          description:
            builderDesc.trim() ||
            (isCustom
              ? `Custom element (${String(mergedSettings.dataSourceMode ?? 'static')})`
              : `Custom ${builderBaseDef?.name ?? 'Showroom'} preset`),
          content: mergedContent,
          settings: mergedSettings,
        });
        onCreatedPreset(created);
        onSelectPreset(created);
      }
      setBuilderName('');
      setBuilderDesc('');
      onClose();
    } finally {
      setSavingBuilder(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add or build an element"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[min(90vh,860px)] w-full max-w-6xl flex-col overflow-hidden border border-gold/50 bg-surface shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-hairline bg-[#122A55] px-6 py-4 text-white">
          <div>
            <h2 className="font-sans text-base font-semibold">
              Add Section or Build Custom Element
            </h2>
            <p className="text-xs text-[#D4DCE8]">
              Preview showroom elements or build a fully custom element with live catalog data and scoped CSS.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Thumbnail theme"
              className="inline-flex border border-white/20 bg-white/10 p-0.5 text-[11px]"
            >
              <button
                type="button"
                onClick={() => setThumbTheme('light')}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 px-2 ${
                  thumbTheme === 'light' ? 'bg-white font-medium text-[#122A55]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                Light
              </button>
              <button
                type="button"
                onClick={() => setThumbTheme('dark')}
                className={`inline-flex h-7 cursor-pointer items-center gap-1 px-2 ${
                  thumbTheme === 'dark' ? 'bg-white font-medium text-[#122A55]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                Dark
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close element modal"
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-white/25 px-3 text-xs font-medium text-white hover:border-rose hover:bg-rose"
            >
              <span>Close</span>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-subtle px-6 py-2.5">
          <div className="flex flex-wrap gap-1.5 text-xs font-medium">
            {(
              [
                ['library', `Page Sections (${elementTypes.length})`],
                ['global', `Reusable Sections (${globalSections.length})`],
                ['presets', `Saved Templates (${presets.length})`],
                ['builder', 'Custom Builder'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setTab(key);
                  if (key === 'builder' && Object.keys(builderContent).length === 0) {
                    initBuilderForKey(builderBaseKey);
                  }
                }}
                className={`inline-flex h-8 cursor-pointer items-center gap-1.5 px-3 transition-colors ${
                  tab === key
                    ? 'bg-[#122A55] text-white'
                    : 'border border-hairline bg-surface text-ink-2 hover:border-gold hover:text-heading'
                }`}
              >
                {key === 'builder' && <Sparkles className="h-3.5 w-3.5 text-[#DFB572]" />}
                {label}
              </button>
            ))}
          </div>

          {tab === 'library' && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search elements…"
                className="h-8 w-44 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none sm:w-52"
              />
              <button
                type="button"
                onClick={openQuickFormBuilder}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 border border-[#122A55] bg-surface px-3 text-xs font-medium text-heading hover:border-rose hover:text-accent-ink"
              >
                <FileText className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                + New Form
              </button>
              <button
                type="button"
                onClick={() => {
                  setBuilderMode('custom');
                  setBuilderStep('setup');
                  setTab('builder');
                }}
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 bg-[#B53555] px-3 text-xs font-medium text-white hover:bg-[#122A55]"
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                + Build Custom HTML
              </button>
            </div>
          )}
        </div>

        {/* Body */}
        <div style={{ scrollbarGutter: 'stable' }} className="min-h-0 flex-1 overflow-y-auto p-6">
          {tab === 'library' && (
            <div className="grid gap-5">
              {/* Category Filter Bar */}
              <div className="flex flex-wrap items-center gap-1.5 border-b border-hairline pb-3 text-xs">
                {(
                  [
                    ['all', 'All'],
                    ['hero', 'Hero'],
                    ['editorial', 'Editorial'],
                    ['navigation', 'Navigation'],
                    ['catalog', 'Catalog'],
                    ['conversion', 'Conversion'],
                  ] as const
                ).map(([catKey, catLabel]) => (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => setCategoryFilter(catKey)}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 border px-2.5 font-medium transition-colors ${
                      categoryFilter === catKey
                        ? 'border-[#122A55] bg-[#122A55] text-white'
                        : 'border-hairline bg-surface text-ink-2 hover:border-gold hover:text-heading'
                    }`}
                  >
                    <span>{catLabel}</span>
                    <span
                      className={`text-[10px] ${
                        categoryFilter === catKey ? 'text-[#D4DCE8]' : 'text-ink-3'
                      }`}
                    >
                      {categoryCounts[catKey] ?? 0}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {filteredTypes.map((def) => (
                <div
                  key={def.id}
                  className="group flex flex-col border border-hairline bg-surface transition-colors hover:border-rose"
                >
                  <MiniSectionPreview
                    previewId={`lib-${def.componentKey}`}
                    componentKey={def.componentKey}
                    content={def.defaultConfig.content}
                    settings={def.defaultConfig.settings}
                    themeMode={thumbTheme}
                  />
                  <div className="flex flex-1 items-start justify-between gap-4 p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-heading">{def.name}</h3>
                        <span className="bg-subtle px-1.5 py-0.5 text-[10px] font-medium capitalize text-ink-3">
                          {def.category}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-2">{def.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectType(def);
                        onClose();
                      }}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 bg-[#122A55] px-3.5 text-xs font-medium text-white hover:bg-[#B53555]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </button>
                  </div>
                </div>
              ))}
              </div>
            </div>
          )}

          {tab === 'global' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {globalSections.map((glob) => (
                <div
                  key={glob.id}
                  className="flex flex-col border border-[#122A55]/30 bg-surface hover:border-rose"
                >
                  <MiniSectionPreview
                    previewId={`glob-${glob.id}`}
                    componentKey={glob.componentKey}
                    content={glob.content}
                    settings={glob.settings}
                    themeMode={thumbTheme}
                  />
                  <div className="flex items-center justify-between gap-4 p-4">
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-heading">
                        <Layers className="h-3.5 w-3.5 text-gold-ink" />
                        {glob.name}
                      </p>
                      <p className="mt-1 text-xs text-ink-3">
                        Shared globally — updating it updates every linked page.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectGlobal(glob);
                        onClose();
                      }}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 bg-[#122A55] px-3.5 text-xs font-medium text-white hover:bg-[#B53555]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Link
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'presets' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {presets.map((preset) => (
                <div
                  key={preset.id}
                  className="flex flex-col border border-hairline bg-surface hover:border-rose"
                >
                  <MiniSectionPreview
                    previewId={`preset-${preset.id}`}
                    componentKey={preset.componentKey}
                    content={preset.content}
                    settings={preset.settings}
                    themeMode={thumbTheme}
                  />
                  <div className="flex items-center justify-between gap-4 p-4">
                    <div>
                      <h3 className="text-sm font-semibold text-heading">{preset.name}</h3>
                      <p className="mt-1 text-xs text-ink-2">{preset.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPreset(preset);
                        onClose();
                      }}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 bg-[#122A55] px-3.5 text-xs font-medium text-white hover:bg-[#B53555]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Use Preset
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'builder' && (
            <form
              onSubmit={handleSaveCustomElement}
              className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]"
            >
              <div className="grid min-w-0 content-start gap-4">
                {/* Mode Toggle: Full Custom vs Existing Blueprint */}
                <div className="grid grid-cols-2 gap-1.5 border border-hairline bg-subtle p-1">
                  <button
                    type="button"
                    onClick={() => setBuilderMode('custom')}
                    className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                      builderMode === 'custom'
                        ? 'bg-[#122A55] text-white'
                        : 'text-ink-2 hover:text-heading'
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    Full Custom Element
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBuilderMode('blueprint');
                      if (Object.keys(builderContent).length === 0) {
                        initBuilderForKey(builderBaseKey);
                      }
                    }}
                    className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 text-xs font-medium transition-colors ${
                      builderMode === 'blueprint'
                        ? 'bg-[#122A55] text-white'
                        : 'text-ink-2 hover:text-heading'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    From Showroom Blueprint
                  </button>
                </div>

                {/* Guided 3-Step Sub-Tabs */}
                <div className="flex gap-1 border-b border-hairline text-xs font-medium">
                  {(
                    [
                      ['setup', '1. Setup & Content'],
                      ['html', '2. Customize HTML'],
                      ['style', '3. Theme & CSS'],
                    ] as const
                  ).map(([stepKey, label]) => (
                    <button
                      key={stepKey}
                      type="button"
                      onClick={() => setBuilderStep(stepKey)}
                      className={`cursor-pointer border-b-2 px-3 py-2 transition-colors ${
                        builderStep === stepKey
                          ? 'border-[#B53555] text-heading'
                          : 'border-transparent text-ink-3 hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {builderStep === 'setup' && (
                  <div className="grid gap-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">Element Name</label>
                        <input
                          value={builderName}
                          onChange={(e) => setBuilderName(e.target.value)}
                          placeholder={
                            builderMode === 'custom'
                              ? 'Auto-named if left blank'
                              : `Custom ${builderBaseDef?.name ?? 'Section'}`
                          }
                          className="h-9 border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">Save As</label>
                        <select
                          value={builderScope}
                          onChange={(e) => setBuilderScope(e.target.value as 'preset' | 'global')}
                          className="h-9 border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                        >
                          <option value="preset">Saved Template (edit per page)</option>
                          <option value="global">Reusable Section (synced across pages)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">Description (optional)</label>
                      <input
                        value={builderDesc}
                        onChange={(e) => setBuilderDesc(e.target.value)}
                        placeholder="Short note for your team on when to use this element"
                        className="h-9 border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                      />
                    </div>

                    {builderMode === 'blueprint' && builderBaseDef && (
                      <>
                        <div className="grid gap-1.5">
                          <label className="text-xs font-medium text-heading">
                            Base Layout Blueprint
                          </label>
                          <select
                            value={builderBaseKey}
                            onChange={(e) => initBuilderForKey(e.target.value)}
                            className="h-9 border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                          >
                            {blueprintTypes.map((def) => (
                              <option key={def.id} value={def.componentKey}>
                                {def.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="border-t border-hairline pt-4">
                          {SINGLE_PRODUCT_KEYS.has(builderBaseDef.componentKey) && (
                            <div className="mb-4">
                              <SingleProductSourceEditor
                                title="Featured Handbag"
                                value={
                                  (Object.keys(builderSettings).length > 0
                                    ? builderSettings
                                    : builderBaseDef.defaultConfig.settings
                                  ).singleProductSource as
                                    | SingleProductDataSourceConfig
                                    | undefined
                                }
                                legacyProductId={
                                  typeof (Object.keys(builderSettings).length > 0
                                    ? builderSettings
                                    : builderBaseDef.defaultConfig.settings
                                  ).productId === 'string'
                                    ? String(
                                        (Object.keys(builderSettings).length > 0
                                          ? builderSettings
                                          : builderBaseDef.defaultConfig.settings
                                        ).productId
                                      )
                                    : undefined
                                }
                                onChange={(nextSingle) =>
                                  setBuilderSettings((prev) => ({
                                    ...(Object.keys(prev).length > 0
                                      ? prev
                                      : builderBaseDef.defaultConfig.settings),
                                    singleProductSource: nextSingle,
                                    productId: nextSingle.productId,
                                  }))
                                }
                              />
                            </div>
                          )}
                          <SchemaFieldRenderer
                            fields={builderBaseDef.configurationSchema.content}
                            values={
                              Object.keys(builderContent).length > 0
                                ? builderContent
                                : builderBaseDef.defaultConfig.content
                            }
                            onChange={(k, v) =>
                              setBuilderContent((prev) => ({
                                ...(Object.keys(prev).length > 0
                                  ? prev
                                  : builderBaseDef.defaultConfig.content),
                                [k]: v,
                              }))
                            }
                          />
                        </div>

                        {builderBaseDef.configurationSchema.settings.length > 0 && (
                          <div className="border-t border-hairline pt-4">
                            <SchemaFieldRenderer
                              fields={builderBaseDef.configurationSchema.settings}
                              values={
                                Object.keys(builderSettings).length > 0
                                  ? builderSettings
                                  : builderBaseDef.defaultConfig.settings
                              }
                              onChange={(k, v) =>
                                setBuilderSettings((prev) => ({
                                  ...(Object.keys(prev).length > 0
                                    ? prev
                                    : builderBaseDef.defaultConfig.settings),
                                  [k]: v,
                                }))
                              }
                            />
                          </div>
                        )}
                      </>
                    )}

                    {builderMode === 'custom' && (
                      <CustomElementInspector
                        content={customContent}
                        settings={customSettings}
                        onChangeContent={setCustomContent}
                        onChangeSettings={setCustomSettings}
                        includeCssEditor={false}
                      />
                    )}
                  </div>
                )}

                {builderStep === 'html' && (
                  <div className="grid gap-4">
                    {builderMode === 'blueprint' && builderBaseDef ? (
                      <>
                        <BlueprintHtmlEditor
                          componentKey={builderBaseDef.componentKey}
                          content={
                            Object.keys(builderContent).length > 0
                              ? builderContent
                              : builderBaseDef.defaultConfig.content
                          }
                          settings={
                            Object.keys(builderSettings).length > 0
                              ? builderSettings
                              : builderBaseDef.defaultConfig.settings
                          }
                          onChangeSettings={setBuilderSettings}
                        />
                        {DYNAMIC_PRODUCT_KEYS.has(builderBaseDef.componentKey) && (
                          <ProductQueryBuilder
                            value={builderSettings.dataSource as ProductDataSourceConfig | undefined}
                            defaultQueryVarsEnabled={
                              builderBaseDef.componentKey === 'catalog_gallery'
                            }
                            onChange={(ds) =>
                              setBuilderSettings((prev) => ({
                                ...prev,
                                dataSource: ds,
                                enablePagination: ds.enablePagination,
                                pageSize: ds.pageSize,
                              }))
                            }
                          />
                        )}
                      </>
                    ) : (
                      <CustomElementInspector
                        content={customContent}
                        settings={customSettings}
                        onChangeContent={setCustomContent}
                        onChangeSettings={setCustomSettings}
                        includeCssEditor={false}
                      />
                    )}
                  </div>
                )}

                {builderStep === 'style' && (
                  <div className="grid gap-4">
                    {builderMode === 'custom' ? (
                      <>
                        <ElementThemeEditor
                          value={customSettings.themeOverride as ElementThemeOverride | undefined}
                          onChange={(themeOverride) =>
                            setCustomSettings((prev) => ({ ...prev, themeOverride }))
                          }
                        />
                        <CustomCssEditor
                          componentKey="custom_element"
                          value={
                            typeof customSettings.customCss === 'string'
                              ? customSettings.customCss
                              : ''
                          }
                          onChange={(css) =>
                            setCustomSettings((prev) => ({ ...prev, customCss: css }))
                          }
                        />
                      </>
                    ) : (
                      builderBaseDef && (
                        <>
                          <ElementThemeEditor
                            value={builderSettings.themeOverride as ElementThemeOverride | undefined}
                            onChange={(themeOverride) =>
                              setBuilderSettings((prev) => ({ ...prev, themeOverride }))
                            }
                          />
                          <CustomCssEditor
                            componentKey={builderBaseDef.componentKey}
                            value={
                              typeof builderSettings.customCss === 'string'
                                ? builderSettings.customCss
                                : ''
                            }
                            onChange={(css) =>
                              setBuilderSettings((prev) => ({ ...prev, customCss: css }))
                            }
                          />
                        </>
                      )
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={savingBuilder}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 bg-[#B53555] px-5 text-xs font-medium text-white hover:bg-[#122A55] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {savingBuilder ? 'Saving…' : 'Create Element & Add to Page'}
                </button>
              </div>

              {/* Sticky Live Preview Pane */}
              <div className="grid min-w-0 content-start gap-2 lg:sticky lg:top-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-heading">Live Element Preview</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PreviewViewportToggle
                      value={builderViewport}
                      onChange={setBuilderViewport}
                      compact
                    />
                    <PreviewThemeToggle value={builderTheme} onChange={setBuilderTheme} compact />
                  </div>
                </div>
                {(() => {
                  const pKey =
                    builderMode === 'custom'
                      ? 'custom_element'
                      : (builderBaseDef?.componentKey ?? 'custom_element');
                  const pContent =
                    builderMode === 'custom'
                      ? customContent
                      : Object.keys(builderContent).length > 0
                        ? builderContent
                        : (builderBaseDef?.defaultConfig.content ?? {});
                  const pSettings =
                    builderMode === 'custom'
                      ? customSettings
                      : Object.keys(builderSettings).length > 0
                        ? builderSettings
                        : (builderBaseDef?.defaultConfig.settings ?? {});
                  const customCss =
                    typeof pSettings.customCss === 'string' ? pSettings.customCss : undefined;
                  const themeOverride =
                    pSettings.themeOverride && typeof pSettings.themeOverride === 'object'
                      ? (pSettings.themeOverride as ElementThemeOverride)
                      : undefined;
                  return (
                    <DualThemePreviewStage
                      viewport={builderViewport}
                      themeMode={builderTheme}
                      height={460}
                      title="Custom element preview"
                    >
                      {isRegisteredComponentKey(pKey) ? (
                        <div className="bg-bg font-serif text-ink">
                          <ScopedElementFrame
                            instanceId={`builder-live-${pKey}`}
                            customCss={customCss}
                            themeOverride={themeOverride}
                          >
                            <SectionWithHtmlOverride
                              componentKey={pKey}
                              instanceId={`builder-live-${pKey}`}
                              content={pContent}
                              settings={pSettings}
                            />
                          </ScopedElementFrame>
                        </div>
                      ) : (
                        <div className="flex h-40 items-center justify-center bg-subtle text-xs text-ink-3">
                          Preview unavailable
                        </div>
                      )}
                    </DualThemePreviewStage>
                  );
                })()}
                <p className="text-[11px] text-ink-3">
                  Updates live in isolated responsive Light &amp; Dark frames—no refresh needed.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
