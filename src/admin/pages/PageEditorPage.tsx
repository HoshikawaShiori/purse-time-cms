import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Code2,
  Copy,
  Database,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Layers,
  Lock,
  MousePointerClick,
  Plus,
  Redo2,
  Save,
  Settings2,
  Trash2,
  Undo2,
  Unlink,
} from 'lucide-react';
import { ScopedElementFrame } from '../../components/common/ScopedElementFrame';
import { Footer } from '../../components/layout/Footer';
import { Header } from '../../components/layout/Header';
import { NavModal } from '../../components/layout/NavModal';
import { PageDynamicDataProvider } from '../../context/PageDynamicDataContext';
import { PageRenderer } from '../../renderer/PageRenderer';
import { resolvePageShell } from '../../shared/resolvePageShell';
import type { ExtendedSiteSettings } from '../../types/admin';
import type { ProductRecord } from '../../types/catalog';
import type {
  ElementPreset,
  ElementThemeOverride,
  ElementTypeDefinition,
  GlobalElementRecord,
  PageElementInstance,
  PageRecord,
  PageRevision,
  ProductDataSourceConfig,
  SingleProductDataSourceConfig,
} from '../../types/cms';
import type { NavigationConfig } from '../../types/site';
import { normalizeSlug } from '../../utils/catalogQuery';
import {
  buildDynamicPreviewPath,
  ensureDynamicSlugPattern,
  extractDynamicParamName,
  isDynamicSlugPattern,
  stripDynamicSlugPattern,
} from '../../utils/dynamicRouteMatch';
import { useAdminAuth } from '../auth/AuthContext';
import { useAdminDialog } from '../components/AdminDialogContext';
import { ActionSettingsEditor } from '../components/ActionSettingsEditor';
import { BlueprintHtmlEditor } from '../components/BlueprintHtmlEditor';
import { CustomCssEditor } from '../components/CustomCssEditor';
import {
  DualThemePreviewStage,
  PreviewThemeToggle,
  PreviewViewportToggle,
} from '../components/ResponsivePreviewFrame';
import {
  VIEWPORT_SPECS,
  type PreviewThemeMode,
  type PreviewViewport,
  type PreviewZoomMode,
} from '../components/previewViewportSpecs';
import { CustomElementInspector } from '../components/CustomElementInspector';
import { ElementPickerModal } from '../components/ElementPickerModal';
import { ElementThemeEditor } from '../components/ElementThemeEditor';
import { PageModalTriggersPanel } from '../components/ModalTriggerEditor';
import { OverrideControl } from '../components/OverrideControl';
import { ProductQueryBuilder } from '../components/ProductQueryBuilder';
import { SchemaFieldRenderer } from '../components/SchemaFieldRenderer';
import { SeoPreviewCard } from '../components/SeoPreviewCard';
import { SingleProductSourceEditor } from '../components/SingleProductSourceEditor';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';

interface PageEditorPageProps {
  basePath: string;
}

interface EditorSnapshot {
  page: PageRecord;
  elements: PageElementInstance[];
}

const DYNAMIC_PRODUCT_KEYS = new Set([
  'featured_carousel',
  'catalog_gallery',
  'product_detail',
  'new_arrivals_grid',
]);
const SINGLE_PRODUCT_KEYS = new Set(['spotlight_piece']);
const CTA_SECTION_KEYS = new Set([
  'hero',
  'split_showcase_hero',
  'minimal_banner_hero',
  'editorial_film_hero',
  'centered_about',
  'faq_accordion',
  'collection_nav',
  'editorial_split',
  'new_arrivals_grid',
  'contact_band',
  'concierge_cta_split',
  'showroom_steps',
  'trust_statement_band',
  'houses_index',
]);

export const PageEditorPage: React.FC<PageEditorPageProps> = ({ basePath }) => {
  const { pageId } = useParams<{ pageId: string }>();
  const navigate = useNavigate();
  const { user, canEditCustomJs, canPublish } = useAdminAuth();
  const { confirm, prompt } = useAdminDialog();
  const adminToast = useAdminToast();
  const prefix = basePath.replace(/\/+$/, '');

  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<PageRecord | null>(null);
  const [otherPageSlugs, setOtherPageSlugs] = useState<string[]>([]);
  const [elements, setElements] = useState<PageElementInstance[]>([]);
  const [elementTypes, setElementTypes] = useState<ElementTypeDefinition[]>([]);
  const [presets, setPresets] = useState<ElementPreset[]>([]);
  const [globalElements, setGlobalElements] = useState<GlobalElementRecord[]>([]);
  const [revisions, setRevisions] = useState<PageRevision[]>([]);
  const [navigation, setNavigation] = useState<NavigationConfig | null>(null);
  const [siteSettings, setSiteSettings] = useState<ExtendedSiteSettings | null>(null);
  const [catalogProducts, setCatalogProducts] = useState<ProductRecord[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'content' | 'layout' | 'advanced'>('content');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const [pageSettingsTab, setPageSettingsTab] = useState<
    'general' | 'seo' | 'overrides' | 'scripts' | 'revisions'
  >('general');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [previewTheme, setPreviewTheme] = useState<PreviewThemeMode>('light');
  const [previewZoom, setPreviewZoom] = useState<PreviewZoomMode>('fit');
  const [previewScale, setPreviewScale] = useState<number>(100);
  const [previewMode, setPreviewMode] = useState<'edit' | 'interact'>('edit');
  const [previewMenuOpen, setPreviewMenuOpen] = useState(false);

  const [past, setPast] = useState<EditorSnapshot[]>([]);
  const [future, setFuture] = useState<EditorSnapshot[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!pageId) return;
      setLoading(true);
      try {
        const [resolved, allPages, types, presetList, globals, revs, nav, settings, products] =
          await Promise.all([
            adminApiProvider.getPageForEditor(pageId),
            adminApiProvider.listAllPages(),
            adminApiProvider.listElementTypes(),
            adminApiProvider.listElementPresets(),
            adminApiProvider.listGlobalElements(),
            adminApiProvider.listPageRevisions(pageId),
            adminApiProvider.getNavigation(),
            adminApiProvider.getSiteSettings(),
            adminApiProvider.listProducts(),
          ]);
        if (!active) return;
        if (resolved) {
          setPage(resolved.page);
          setElements(resolved.elements);
          setSelectedId(resolved.elements[0]?.id ?? null);
          setOtherPageSlugs(
            allPages
              .filter((p) => p.id !== resolved.page.id)
              .map((p) => normalizeSlug(p.slug).toLowerCase())
          );
        } else {
          setPage(null);
        }
        setElementTypes(types);
        setPresets(presetList);
        setGlobalElements(globals);
        setRevisions(revs);
        setNavigation(nav);
        setSiteSettings(settings);
        setCatalogProducts(products);
      } catch (err) {
        if (active) {
          adminToast.error(
            err instanceof Error ? err.message : 'Unable to load this page.',
            'Load failed'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  const showToast = (msg: string) => {
    adminToast.success(msg);
  };

  const pushHistory = (nextPage: PageRecord, nextElements: PageElementInstance[]) => {
    if (page) {
      setPast((p) => [...p.slice(-19), { page, elements }]);
      setFuture([]);
    }
    setPage(nextPage);
    setElements(nextElements);
    setDirty(true);
  };

  const handleUndo = () => {
    if (!page || past.length === 0) return;
    const prev = past[past.length - 1];
    setFuture((f) => [{ page, elements }, ...f]);
    setPast((p) => p.slice(0, -1));
    setPage(prev.page);
    setElements(prev.elements);
  };

  const handleRedo = () => {
    if (!page || future.length === 0) return;
    const next = future[0];
    setPast((p) => [...p, { page, elements }]);
    setFuture((f) => f.slice(1));
    setPage(next.page);
    setElements(next.elements);
  };

  const selectedElement = useMemo(
    () => elements.find((el) => el.id === selectedId) ?? null,
    [elements, selectedId]
  );

  const selectedTypeDef = useMemo(
    () =>
      selectedElement
        ? elementTypes.find((t) => t.componentKey === selectedElement.componentKey) ?? null
        : null,
    [selectedElement, elementTypes]
  );

  const effectiveShell = useMemo(() => {
    if (!page) return null;
    return resolvePageShell({
      page,
      elements,
      globalElements,
      navigation,
      siteSettings,
    });
  }, [page, elements, globalElements, navigation, siteSettings]);

  const addElementFromType = (def: ElementTypeDefinition) => {
    if (!page) return;
    const now = new Date().toISOString();
    const instance: PageElementInstance = {
      id: `inst-${Date.now().toString(36)}`,
      pageId: page.id,
      elementTypeId: def.id,
      componentKey: def.componentKey,
      position: elements.length + 1,
      isEnabled: true,
      content: JSON.parse(JSON.stringify(def.defaultConfig.content)),
      settings: JSON.parse(JSON.stringify(def.defaultConfig.settings)),
      createdAt: now,
      updatedAt: now,
    };
    pushHistory(page, [...elements, instance]);
    setSelectedId(instance.id);
    showToast(`Added "${def.name}"`);
  };

  const addElementFromPreset = (preset: ElementPreset) => {
    if (!page) return;
    const now = new Date().toISOString();
    const instance: PageElementInstance = {
      id: `inst-${Date.now().toString(36)}`,
      pageId: page.id,
      elementTypeId: preset.elementTypeId,
      componentKey: preset.componentKey,
      position: elements.length + 1,
      isEnabled: true,
      content: JSON.parse(JSON.stringify(preset.content)),
      settings: JSON.parse(JSON.stringify(preset.settings)),
      createdAt: now,
      updatedAt: now,
    };
    pushHistory(page, [...elements, instance]);
    setSelectedId(instance.id);
    showToast(`Added preset "${preset.name}"`);
  };

  const addGlobalSection = (glob: GlobalElementRecord) => {
    if (!page) return;
    const now = new Date().toISOString();
    const typeDef = elementTypes.find((t) => t.componentKey === glob.componentKey);
    const instance: PageElementInstance = {
      id: `inst-${Date.now().toString(36)}`,
      pageId: page.id,
      elementTypeId: typeDef?.id ?? `el-type-${glob.componentKey}`,
      componentKey: glob.componentKey,
      globalElementId: glob.id,
      position: elements.length + 1,
      isEnabled: true,
      content: JSON.parse(JSON.stringify(glob.content)),
      settings: JSON.parse(JSON.stringify(glob.settings)),
      createdAt: now,
      updatedAt: now,
    };
    pushHistory(page, [...elements, instance]);
    setSelectedId(instance.id);
    showToast(`Linked global section "${glob.name}"`);
  };

  const reorderElements = (fromIdx: number, toIdx: number) => {
    if (!page || fromIdx === toIdx || toIdx < 0 || toIdx >= elements.length) return;
    const next = [...elements];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const reindexed = next.map((el, i) => ({ ...el, position: i + 1 }));
    pushHistory(page, reindexed);
  };

  const duplicateElement = (el: PageElementInstance) => {
    if (!page) return;
    const copy: PageElementInstance = {
      ...JSON.parse(JSON.stringify(el)),
      id: `inst-${Date.now().toString(36)}`,
      position: elements.length + 1,
    };
    pushHistory(page, [...elements, copy]);
    setSelectedId(copy.id);
  };

  const deleteElement = async (el: PageElementInstance) => {
    if (!page) return;
    const def = elementTypes.find((t) => t.componentKey === el.componentKey);
    const label = def?.name ?? el.componentKey;
    const ok = await confirm({
      title: 'Delete Section',
      message: `Remove "${label}" from this page? You can use Undo to restore it before saving.`,
      confirmLabel: 'Delete Section',
      tone: 'danger',
    });
    if (!ok) return;
    const next = elements
      .filter((item) => item.id !== el.id)
      .map((item, i) => ({ ...item, position: i + 1 }));
    pushHistory(page, next);
    if (selectedId === el.id) setSelectedId(next[0]?.id ?? null);
    showToast(`Deleted "${label}"`);
  };

  const updateSelectedContent = (key: string, val: unknown) => {
    if (!page || !selectedElement) return;
    const next = elements.map((el) =>
      el.id === selectedElement.id ? { ...el, content: { ...el.content, [key]: val } } : el
    );
    pushHistory(page, next);
  };

  const updateSelectedSetting = (key: string, val: unknown) => {
    if (!page || !selectedElement) return;
    const next = elements.map((el) =>
      el.id === selectedElement.id ? { ...el, settings: { ...el.settings, [key]: val } } : el
    );
    pushHistory(page, next);
  };

  const replaceSelectedContent = (nextContent: Record<string, unknown>) => {
    if (!page || !selectedElement) return;
    const next = elements.map((el) =>
      el.id === selectedElement.id ? { ...el, content: nextContent } : el
    );
    pushHistory(page, next);
  };

  const replaceSelectedSettings = (nextSettings: Record<string, unknown>) => {
    if (!page || !selectedElement) return;
    const next = elements.map((el) =>
      el.id === selectedElement.id ? { ...el, settings: nextSettings } : el
    );
    pushHistory(page, next);
  };

  const promoteSelectedToGlobal = async () => {
    if (!page || !selectedElement) return;
    const name = await prompt({
      title: 'Save as Global Shared Section',
      message:
        'Promoting this section lets you link it onto multiple pages and update every copy at once.',
      label: 'Global Element Name',
      defaultValue: selectedTypeDef?.name ?? 'Shared Section',
      confirmLabel: 'Save Global Element',
    });
    if (!name?.trim()) return;
    const now = new Date().toISOString();
    try {
      const saved = await adminApiProvider.saveGlobalElement({
        id: `glob-sec-${Date.now().toString(36)}`,
        name: name.trim(),
        slot: 'section',
        componentKey: selectedElement.componentKey,
        content: selectedElement.content,
        settings: selectedElement.settings,
        createdAt: now,
        updatedAt: now,
      });
      setGlobalElements((prev) => [...prev, saved]);
      pushHistory(
        page,
        elements.map((el) => (el.id === selectedElement.id ? { ...el, globalElementId: saved.id } : el))
      );
      adminToast.success(`Saved "${saved.name}" as a reusable section.`);
    } catch (err) {
      adminToast.error(
        err instanceof Error ? err.message : 'Unable to save reusable section.',
        'Save failed'
      );
    }
  };

  const detachSelectedFromGlobal = () => {
    if (!page || !selectedElement) return;
    pushHistory(
      page,
      elements.map((el) => (el.id === selectedElement.id ? { ...el, globalElementId: null } : el))
    );
    adminToast.info('Detached into a page-specific section.');
  };

  const handleLeaveEditor = async () => {
    if (dirty) {
      const ok = await confirm({
        title: 'Discard Unsaved Changes?',
        message: 'You have unsaved edits on this page. Leave without saving?',
        confirmLabel: 'Leave Without Saving',
        cancelLabel: 'Keep Editing',
        tone: 'danger',
      });
      if (!ok) return;
    }
    navigate(`${prefix}/pages`);
  };

  const handleSave = async (publish: boolean) => {
    if (!page) return;
    if (!page.name.trim()) {
      setSelectedId(null);
      setPageSettingsTab('general');
      adminToast.error('Enter a Page Name before saving.', 'Missing page name');
      return;
    }
    const cleanSlug = page.slug.trim();
    if (!cleanSlug) {
      setSelectedId(null);
      setPageSettingsTab('general');
      adminToast.error('Enter a valid Page Address (URL) before saving.', 'Missing URL');
      return;
    }
    const normalizedSlug = normalizeSlug(cleanSlug).toLowerCase();
    if (otherPageSlugs.includes(normalizedSlug)) {
      setSelectedId(null);
      setPageSettingsTab('general');
      adminToast.error(
        `Another page already uses "${normalizedSlug}". Choose a unique URL.`,
        'Duplicate URL'
      );
      return;
    }

    setSaving(true);
    try {
      const saved = await adminApiProvider.savePage(page, elements, {
        publish,
        author: user.name,
      });
      setPage(saved.page);
      setElements(saved.elements);
      setDirty(false);
      const revs = await adminApiProvider.listPageRevisions(saved.page.id);
      setRevisions(revs);
      adminToast.success(
        publish
          ? `"${saved.page.name}" published live on ${saved.page.slug}.`
          : `Draft saved for "${saved.page.name}".`
      );
    } catch (err) {
      adminToast.error(
        err instanceof Error ? err.message : 'Unable to save page changes.',
        'Save failed'
      );
    } finally {
      setSaving(false);
    }
  };

  /* Reset inspector tab to plain-English Content tab whenever switching selected section */
  useEffect(() => {
    setInspectorTab('content');
  }, [selectedId]);

  /* Keyboard shortcut Ctrl+S / Cmd+S to save draft quickly */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (canPublish && !saving && page) {
          void handleSave(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canPublish, saving, page, elements]);

  const elementLabels = useMemo(() => {
    const map: Record<string, string> = {};
    elements.forEach((el) => {
      const def = elementTypes.find((t) => t.componentKey === el.componentKey);
      map[el.id] =
        el.componentKey === 'custom_element' &&
        typeof el.content?.title === 'string' &&
        el.content.title.trim()
          ? el.content.title
          : (def?.name ?? el.componentKey);
    });
    return map;
  }, [elements, elementTypes]);

  const isDynamicPage = Boolean(
    page && (page.dataSource?.enabled || isDynamicSlugPattern(page.slug))
  );

  const previewProduct = useMemo<ProductRecord | null>(() => {
    if (!isDynamicPage || catalogProducts.length === 0) return null;
    const preferredSlug = page?.dataSource?.previewSlug;
    if (preferredSlug) {
      const match = catalogProducts.find((p) => p.slug === preferredSlug);
      if (match) return match;
    }
    return catalogProducts[0] ?? null;
  }, [isDynamicPage, catalogProducts, page?.dataSource?.previewSlug]);

  if (loading) {
    return <div className="p-8 font-sans text-sm text-ink-2">Loading visual page editor…</div>;
  }

  if (!page || !effectiveShell) {
    return (
      <div className="mx-auto max-w-lg px-6 py-16 text-center font-sans">
        <div className="border border-hairline bg-surface p-8">
          <h1 className="text-lg font-semibold text-heading">Page not found</h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-2">
            The requested page could not be found or may have been deleted.
          </p>
          <Link
            to={`${prefix}/pages`}
            className="mt-5 inline-flex h-9 items-center gap-1.5 bg-[#122A55] px-4 text-xs font-medium text-white hover:bg-[#B53555]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Pages
          </Link>
        </div>
      </div>
    );
  }

  const vpSpec = VIEWPORT_SPECS[viewport];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] dark:bg-[#1A1918] lg:h-screen lg:overflow-hidden">
      {/* Top Action Bar — wraps cleanly on every viewport width */}
      <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-hairline bg-surface px-4 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void handleLeaveEditor()}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-hairline px-2.5 text-xs font-medium text-ink-2 hover:border-gold hover:text-heading"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Pages
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h1 className="truncate font-sans text-sm font-semibold text-heading">{page.name}</h1>
              <span className="hidden font-mono text-[11px] text-ink-3 sm:inline">{page.slug}</span>
              {isDynamicPage && (
                <span className="hidden items-center gap-1 bg-[#B47C2E]/18 px-1.5 py-0.5 font-mono text-[10px] font-medium text-gold-ink sm:inline-flex">
                  <Database className="h-2.5 w-2.5" aria-hidden="true" />
                  Dynamic
                </span>
              )}
              <span
                className={`px-1.5 py-0.5 text-[10px] font-medium ${
                  page.status === 'published'
                    ? 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]'
                    : 'bg-[#D97706]/15 text-[#B45309] dark:text-[#FBBF24]'
                }`}
              >
                {page.status === 'published' ? 'Live' : 'Draft'}
              </span>
              {dirty && (
                <span className="border border-[#D97706]/40 bg-[#D97706]/12 px-1.5 py-0.5 text-[10px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                  Unsaved changes
                </span>
              )}
              {!canPublish && (
                <span className="border border-hairline bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-3">
                  View only
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Viewport Switcher + Theme + Zoom + Edit/Interact Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <PreviewViewportToggle value={viewport} onChange={setViewport} />
          <span className="hidden font-mono text-[10px] text-ink-3 xl:inline">
            {vpSpec.width}×{vpSpec.height}
          </span>
          <button
            type="button"
            onClick={() => setPreviewZoom((prev) => (prev === 'fit' ? 'actual' : 'fit'))}
            title="Toggle Fit-to-pane vs 100% actual pixels"
            className="inline-flex h-8 cursor-pointer items-center border border-hairline bg-subtle px-2 font-mono text-[10px] font-medium text-ink-2 hover:border-gold hover:text-heading"
          >
            {previewZoom === 'fit' ? `Fit ${previewScale}%` : '100%'}
          </button>
          <PreviewThemeToggle value={previewTheme} onChange={setPreviewTheme} />
          <button
            type="button"
            onClick={() => setPreviewMode((m) => (m === 'edit' ? 'interact' : 'edit'))}
            title="Switch between clicking sections to edit or interacting live (scroll, dropdowns, mobile menu)"
            className={`inline-flex h-8 cursor-pointer items-center gap-1 border px-2.5 text-xs font-medium transition-colors ${
              previewMode === 'interact'
                ? 'border-[#122A55] bg-[#122A55] text-white'
                : 'border-hairline bg-subtle text-ink-2 hover:border-gold hover:text-heading'
            }`}
          >
            <MousePointerClick className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{previewMode === 'interact' ? 'Interact' : 'Edit'}</span>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Undo"
            className="inline-grid h-8 w-8 cursor-pointer place-items-center border border-hairline text-ink-2 hover:border-gold disabled:cursor-default disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo"
            className="inline-grid h-8 w-8 cursor-pointer place-items-center border border-hairline text-ink-2 hover:border-gold disabled:cursor-default disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 border px-3 text-xs font-medium transition-colors ${
              selectedId === null
                ? 'border-[#122A55] bg-[#122A55] text-white'
                : 'border-hairline text-ink-2 hover:border-gold hover:text-heading'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Page Settings</span>
          </button>
          <button
            type="button"
            disabled={saving || !canPublish}
            onClick={() => void handleSave(false)}
            title="Save Draft (Ctrl+S)"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-control px-3 text-xs font-medium text-heading hover:bg-raised disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            {saving ? 'Saving…' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={saving || !canPublish}
            onClick={() => void handleSave(true)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 bg-[#B53555] px-3.5 text-xs font-medium text-white hover:bg-[#122A55] disabled:opacity-50"
          >
            Publish Live
          </button>
        </div>
      </header>

      {/* 3-Pane Visual Builder Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)_360px]">
        {/* LEFT RAIL: Drag-and-Drop Page Outline + Add Element Modal Trigger */}
        <aside className="flex min-h-0 flex-col border-r border-hairline bg-surface">
          <div className="flex items-center justify-between border-b border-hairline px-3 py-2.5">
            <span className="text-xs font-semibold text-heading">
              Page Sections ({elements.length})
            </span>
            <button
              type="button"
              id="openElementPickerBtn"
              onClick={() => setPickerOpen(true)}
              className="inline-flex h-7 cursor-pointer items-center gap-1 bg-[#122A55] px-2.5 text-[11px] font-medium text-white hover:bg-[#B53555]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Element
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            <div className="grid gap-1.5">
              {/* Header Slot */}
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setPageSettingsTab('overrides');
                }}
                className="flex w-full cursor-pointer items-center justify-between border border-dashed border-hairline bg-subtle px-2.5 py-2 text-left text-xs hover:border-gold"
              >
                <span className="truncate font-medium text-ink-2">
                  Header: {effectiveShell.header.label}
                </span>
                <span className="shrink-0 text-[10px] text-gold-ink">
                  {effectiveShell.header.source === 'override' ? 'Override' : 'Global'}
                </span>
              </button>

              {/* Mobile / Side Menu Slot */}
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setPageSettingsTab('overrides');
                }}
                className="flex w-full cursor-pointer items-center justify-between border border-dashed border-hairline bg-subtle px-2.5 py-2 text-left text-xs hover:border-gold"
              >
                <span className="truncate font-medium text-ink-2">
                  Menu: {effectiveShell.menu.label}
                </span>
                <span className="shrink-0 text-[10px] text-gold-ink">
                  {effectiveShell.menu.source === 'override' ? 'Override' : 'Global'}
                </span>
              </button>

              {/* Draggable Ordered Page Elements */}
              {elements.map((el, idx) => {
                const def = elementTypes.find((t) => t.componentKey === el.componentKey);
                const isSelected = el.id === selectedId;
                const isDropTarget = dragOverIndex === idx && dragIndex !== idx;
                return (
                  <div
                    key={el.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverIndex(idx);
                    }}
                    onDragLeave={() => setDragOverIndex(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (dragIndex !== null) reorderElements(dragIndex, idx);
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDragOverIndex(null);
                    }}
                    className={`border p-2 transition-colors ${
                      isDropTarget
                        ? 'border-t-2 border-t-[#B53555] border-hairline bg-[#B53555]/5'
                        : isSelected
                          ? 'border-[#B53555] bg-[#B53555]/8'
                          : 'border-hairline bg-surface hover:border-gold/60'
                    }`}
                  >
                    <div className="grid gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {/* Drag Handle Bar */}
                        <span
                          title="Drag to reorder section"
                          className="inline-grid h-6 w-5 shrink-0 cursor-grab place-items-center text-ink-3 hover:text-heading active:cursor-grabbing"
                          aria-hidden="true"
                        >
                          <GripVertical className="h-3.5 w-3.5" />
                        </span>

                        <button
                          type="button"
                          onClick={() => setSelectedId(el.id)}
                          className="min-w-0 flex-1 cursor-pointer text-left"
                        >
                          <p
                            className={`truncate text-xs font-medium ${
                              el.isEnabled ? 'text-heading' : 'text-ink-3 line-through'
                            }`}
                          >
                            {el.componentKey === 'custom_element' &&
                            typeof el.content?.title === 'string' &&
                            el.content.title.trim()
                              ? el.content.title
                              : (def?.name ?? el.componentKey)}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1">
                            {el.globalElementId && (
                              <span className="bg-[#122A55]/12 px-1.5 text-[10px] font-medium text-heading">
                                Global
                              </span>
                            )}
                            {el.componentKey === 'custom_element' && (
                              <span className="bg-[#B47C2E]/15 px-1.5 text-[10px] font-medium text-gold-ink">
                                Custom
                              </span>
                            )}
                            {typeof el.settings?.customCss === 'string' &&
                              el.settings.customCss.trim().length > 0 && (
                                <span className="bg-[#B53555]/12 px-1.5 font-mono text-[9px] font-medium text-accent-ink">
                                  CSS
                                </span>
                              )}
                            {Boolean(el.settings?.customHtmlEnabled) &&
                              typeof el.settings?.customHtmlTemplate === 'string' &&
                              el.settings.customHtmlTemplate.trim().length > 0 && (
                                <span className="bg-[#122A55]/15 px-1.5 font-mono text-[9px] font-medium text-heading">
                                  HTML
                                </span>
                              )}
                            {(el.settings?.themeOverride as ElementThemeOverride | undefined)
                              ?.enabled && (
                              <span className="bg-[#B47C2E]/18 px-1.5 font-mono text-[9px] font-medium text-gold-ink">
                                Theme
                              </span>
                            )}
                            {!el.isEnabled && (
                              <span className="text-[10px] text-ink-3">Hidden</span>
                            )}
                          </div>
                        </button>
                      </div>

                      <div className="flex items-center justify-end gap-0.5 border-t border-hairline/60 pt-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderElements(idx, idx - 1)}
                          title="Move up"
                          className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === elements.length - 1}
                          onClick={() => reorderElements(idx, idx + 1)}
                          title="Move down"
                          className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            pushHistory(
                              page,
                              elements.map((item) =>
                                item.id === el.id ? { ...item, isEnabled: !item.isEnabled } : item
                              )
                            )
                          }
                          title={el.isEnabled ? 'Hide section (keep on page)' : 'Show section'}
                          className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading"
                        >
                          {el.isEnabled ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3 text-[#D97706]" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => duplicateElement(el)}
                          title="Duplicate section"
                          className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:text-heading"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteElement(el)}
                          title="Delete section permanently"
                          className="inline-grid h-6 w-6 cursor-pointer place-items-center text-ink-3 hover:bg-error/10 hover:text-error"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Footer Slot */}
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setPageSettingsTab('overrides');
                }}
                className="flex w-full cursor-pointer items-center justify-between border border-dashed border-hairline bg-subtle px-2.5 py-2 text-left text-xs hover:border-gold"
              >
                <span className="truncate font-medium text-ink-2">
                  Footer: {effectiveShell.footer.label}
                </span>
                <span className="shrink-0 text-[10px] text-gold-ink">
                  {effectiveShell.footer.source === 'override' ? 'Override' : 'Global'}
                </span>
              </button>
            </div>
          </div>
        </aside>

        {/* CENTER LIVE PREVIEW CANVAS — Updates instantaneously as you edit */}
        <section
          aria-label="Live page preview"
          style={{ scrollbarGutter: 'stable' }}
          className="min-h-0 min-w-0 overflow-y-auto bg-[#ECE9E2] p-4 dark:bg-[#141312] md:p-6"
        >
          {isDynamicPage && catalogProducts.length > 0 && (
            <div className="mx-auto mb-3 flex max-w-4xl flex-wrap items-center justify-between gap-2 border border-gold/50 bg-surface px-3 py-2 text-xs text-ink-2">
              <span className="inline-flex items-center gap-2">
                <Database className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                <span>
                  Dynamic route <code className="font-mono text-heading">{page.slug}</code> —
                  previewing:
                </span>
              </span>
              <select
                aria-label="Preview handbag for dynamic page"
                value={previewProduct?.slug ?? ''}
                onChange={(e) =>
                  pushHistory(
                    {
                      ...page,
                      dataSource: {
                        enabled: true,
                        entity: page.dataSource?.entity ?? 'product',
                        paramName:
                          page.dataSource?.paramName ?? extractDynamicParamName(page.slug),
                        previewSlug: e.target.value,
                      },
                    },
                    elements
                  )
                }
                className="h-7 border border-control bg-bg px-2 text-xs text-heading focus:border-rose focus:outline-none"
              >
                {catalogProducts.map((prod) => (
                  <option key={prod.id} value={prod.slug}>
                    {prod.fullName} (/{prod.slug})
                  </option>
                ))}
              </select>
            </div>
          )}

          {page.customScripts?.enabled && (
            <div className="mx-auto mb-3 flex max-w-4xl items-center justify-between border border-gold/50 bg-surface px-3 py-2 text-xs text-ink-2">
              <span className="inline-flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-gold-ink" />
                Custom JavaScript is paused inside the editor preview for safety.
              </span>
            </div>
          )}

          <DualThemePreviewStage
            viewport={viewport}
            themeMode={previewTheme}
            zoomMode={previewZoom}
            height={vpSpec.height}
            title={`Preview: ${page.name}`}
            siteSettingsOverride={siteSettings}
            onScaleChange={setPreviewScale}
          >
            <div className="relative min-h-screen bg-bg font-serif text-ink">
              {/* Real Storefront Header */}
              {effectiveShell.header.visible ? (
                <div
                  onClick={
                    previewMode === 'edit'
                      ? () => {
                          setSelectedId(null);
                          setPageSettingsTab('overrides');
                        }
                      : undefined
                  }
                  title={
                    previewMode === 'edit' ? 'Click to configure Header & Logo override' : undefined
                  }
                  className={previewMode === 'edit' ? 'group/hdr cursor-pointer' : ''}
                >
                  <div className={previewMode === 'edit' ? 'pointer-events-none' : ''}>
                    <ScopedElementFrame
                      instanceId="site-header"
                      customCss={effectiveShell.header.customCss}
                      themeOverride={effectiveShell.header.themeOverride}
                    >
                      <Header
                        pageVariant={page.slug === '/' ? 'home' : 'inner'}
                        overrideConfig={effectiveShell.header}
                        menuVisibleOverride={effectiveShell.menu.visible}
                        onOpenMenuOverride={() => setPreviewMenuOpen(true)}
                        onOpenInquiryOverride={() =>
                          adminToast.info('Inquiry modal triggered inside preview.')
                        }
                      />
                    </ScopedElementFrame>
                  </div>
                </div>
              ) : (
                <div className="border-b border-dashed border-hairline bg-subtle px-4 py-1.5 text-center font-sans text-[11px] text-ink-3">
                  Header is hidden on this page
                </div>
              )}

              {/* Live Storefront Section Preview (click any section directly to edit in Edit mode) */}
              <main className="font-serif">
                <PageDynamicDataProvider
                  value={{
                    isDynamicPage,
                    slugParam: isDynamicPage ? (previewProduct?.slug ?? null) : null,
                    product: isDynamicPage ? previewProduct : null,
                  }}
                >
                  <PageRenderer
                    elements={effectiveShell.elements}
                    selectedElementId={previewMode === 'edit' ? selectedId : null}
                    onSelectElement={previewMode === 'edit' ? (id) => setSelectedId(id) : undefined}
                    elementLabels={elementLabels}
                    disableReveal
                  />
                </PageDynamicDataProvider>
              </main>

              {/* Real Storefront Footer */}
              {effectiveShell.footer.visible ? (
                <div
                  onClick={
                    previewMode === 'edit'
                      ? () => {
                          setSelectedId(null);
                          setPageSettingsTab('overrides');
                        }
                      : undefined
                  }
                  title={
                    previewMode === 'edit' ? 'Click to configure Footer & Logo override' : undefined
                  }
                  className={previewMode === 'edit' ? 'cursor-pointer' : ''}
                >
                  <div className={previewMode === 'edit' ? 'pointer-events-none' : ''}>
                    <ScopedElementFrame
                      instanceId="site-footer"
                      customCss={effectiveShell.footer.customCss}
                      themeOverride={effectiveShell.footer.themeOverride}
                    >
                      <Footer
                        overrideConfig={effectiveShell.footer}
                        onOpenInquiryOverride={() =>
                          adminToast.info('Inquiry modal triggered inside preview.')
                        }
                      />
                    </ScopedElementFrame>
                  </div>
                </div>
              ) : (
                <div className="border-t border-dashed border-hairline bg-subtle px-4 py-1.5 text-center font-sans text-[11px] text-ink-3">
                  Footer is hidden on this page
                </div>
              )}

              {/* Real Side / Mobile Menu inside the isolated viewport */}
              <ScopedElementFrame
                instanceId="site-menu"
                customCss={effectiveShell.menu.customCss}
                themeOverride={effectiveShell.menu.themeOverride}
              >
                <NavModal
                  overrideConfig={effectiveShell.menu}
                  openOverride={previewMenuOpen}
                  onCloseOverride={() => setPreviewMenuOpen(false)}
                  onOpenInquiryOverride={() => {
                    setPreviewMenuOpen(false);
                    adminToast.info('Inquiry modal triggered inside preview.');
                  }}
                />
              </ScopedElementFrame>
            </div>
          </DualThemePreviewStage>
        </section>

        {/* RIGHT INSPECTOR: Selected Element OR Page Settings */}
        <aside className="flex min-h-0 min-w-0 flex-col border-t border-hairline bg-surface lg:border-t-0 lg:border-l">
          {selectedElement ? (
            <>
              <div className="border-b border-hairline px-4 pt-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-heading">
                      {elementLabels[selectedElement.id] ??
                        selectedTypeDef?.name ??
                        selectedElement.componentKey}
                    </p>
                    <p className="text-[11px] text-ink-3">
                      {selectedElement.globalElementId
                        ? 'Shared across multiple pages'
                        : 'Changes update the preview live'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="shrink-0 cursor-pointer text-[11px] font-medium text-accent-ink hover:underline"
                  >
                    Page Settings
                  </button>
                </div>

                {/* Progressive Disclosure Tabs: Content (default) | Style & Data | HTML & CSS */}
                <div
                  role="tablist"
                  aria-label="Section inspector tabs"
                  className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs"
                >
                  {(
                    [
                      ['content', 'Content'],
                      ['layout', 'Style & Data'],
                      ['advanced', 'HTML & CSS'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={inspectorTab === key}
                      onClick={() => setInspectorTab(key)}
                      className={`cursor-pointer pb-2 font-medium transition-colors ${
                        inspectorTab === key
                          ? 'border-b-2 border-[#B53555] text-heading'
                          : 'text-ink-3 hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto p-4">
                {selectedElement.globalElementId ? (
                  <>
                    <div className="grid gap-2 border border-[#122A55]/30 bg-[#122A55]/6 p-3 text-xs">
                      <p className="font-medium text-heading">Reusable Section</p>
                      <p className="text-[11px] text-ink-2">
                        Edit this section once inside Reusable Sections to update every page using
                        it, or detach it to edit only this page.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Link
                          to={`${prefix}/elements?tab=section`}
                          className="inline-flex h-8 items-center gap-1 bg-[#122A55] px-2.5 text-[11px] font-medium text-white"
                        >
                          <Layers className="h-3 w-3" aria-hidden="true" />
                          Edit Reusable Section
                        </Link>
                        <button
                          type="button"
                          onClick={detachSelectedFromGlobal}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-[11px] font-medium text-heading hover:border-rose"
                        >
                          <Unlink className="h-3 w-3" aria-hidden="true" />
                          Customize This Page Only
                        </button>
                      </div>
                    </div>

                    {inspectorTab === 'advanced' && (
                      <div className="grid gap-4">
                        <ElementThemeEditor
                          title="Page-Level Theme Override"
                          value={
                            selectedElement.settings.themeOverride as
                              | ElementThemeOverride
                              | undefined
                          }
                          onChange={(themeOverride) =>
                            updateSelectedSetting('themeOverride', themeOverride)
                          }
                        />
                        <CustomCssEditor
                          label="Page-Level CSS Override"
                          componentKey={selectedElement.componentKey}
                          value={
                            typeof selectedElement.settings.customCss === 'string'
                              ? selectedElement.settings.customCss
                              : ''
                          }
                          onChange={(css) => updateSelectedSetting('customCss', css)}
                          compact
                        />
                      </div>
                    )}
                  </>
                ) : selectedElement.componentKey === 'custom_element' ? (
                  inspectorTab === 'advanced' ? (
                    <div className="grid gap-4">
                      <ElementThemeEditor
                        value={
                          selectedElement.settings.themeOverride as
                            | ElementThemeOverride
                            | undefined
                        }
                        onChange={(themeOverride) =>
                          updateSelectedSetting('themeOverride', themeOverride)
                        }
                      />
                      <CustomCssEditor
                        componentKey="custom_element"
                        value={
                          typeof selectedElement.settings.customCss === 'string'
                            ? selectedElement.settings.customCss
                            : ''
                        }
                        onChange={(css) => updateSelectedSetting('customCss', css)}
                      />
                      <div className="flex items-center justify-between border border-hairline bg-subtle px-3 py-2.5">
                        <span className="text-[11px] text-ink-2">Reuse across pages?</span>
                        <button
                          type="button"
                          onClick={() => void promoteSelectedToGlobal()}
                          className="cursor-pointer text-xs font-medium text-accent-ink underline"
                        >
                          Save as Reusable Section
                        </button>
                      </div>
                    </div>
                  ) : (
                    <CustomElementInspector
                      content={selectedElement.content}
                      settings={selectedElement.settings}
                      onChangeContent={replaceSelectedContent}
                      onChangeSettings={replaceSelectedSettings}
                      includeCssEditor={false}
                    />
                  )
                ) : (
                  <>
                    {inspectorTab === 'content' && selectedTypeDef && (
                      <div className="grid gap-4">
                        {SINGLE_PRODUCT_KEYS.has(selectedElement.componentKey) && (
                          <SingleProductSourceEditor
                            title="Featured Handbag"
                            value={
                              selectedElement.settings.singleProductSource as
                                | SingleProductDataSourceConfig
                                | undefined
                            }
                            legacyProductId={
                              typeof selectedElement.settings.productId === 'string'
                                ? selectedElement.settings.productId
                                : undefined
                            }
                            pageIsDynamic={isDynamicPage}
                            pageSlugPattern={page.slug}
                            onChange={(nextSingle) =>
                              replaceSelectedSettings({
                                ...selectedElement.settings,
                                singleProductSource: nextSingle,
                                productId: nextSingle.productId,
                              })
                            }
                          />
                        )}
                        <SchemaFieldRenderer
                          fields={selectedTypeDef.configurationSchema.content}
                          values={selectedElement.content}
                          onChange={updateSelectedContent}
                        />
                        {selectedElement.componentKey === 'editorial_split' && (
                          <div className="border-t border-hairline pt-4">
                            <SchemaFieldRenderer
                              fields={[
                                {
                                  key: 'imagePosition',
                                  label: 'Image placement',
                                  type: 'select',
                                  options: [
                                    { label: 'Left', value: 'left' },
                                    { label: 'Right', value: 'right' },
                                  ],
                                },
                              ]}
                              values={selectedElement.settings}
                              onChange={updateSelectedSetting}
                            />
                          </div>
                        )}
                        {CTA_SECTION_KEYS.has(selectedElement.componentKey) && (
                          <div className="grid gap-3 border-t border-hairline pt-4">
                            {selectedElement.componentKey === 'hero' && (
                              <div className="grid gap-1.5">
                                <label className="text-xs font-medium text-heading">
                                  Primary Button Label
                                </label>
                                <input
                                  type="text"
                                  value={
                                    typeof selectedElement.content.ctaLabel === 'string'
                                      ? selectedElement.content.ctaLabel
                                      : 'Browse all bags'
                                  }
                                  onChange={(e) =>
                                    updateSelectedContent('ctaLabel', e.target.value)
                                  }
                                  className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                                />
                              </div>
                            )}
                            <ActionSettingsEditor
                              title={
                                selectedElement.componentKey === 'hero'
                                  ? 'Primary Button Action'
                                  : 'Button / Link Action'
                              }
                              value={{
                                action:
                                  (selectedElement.settings.ctaAction as
                                    | 'navigate'
                                    | 'link'
                                    | 'scroll_section'
                                    | 'open_modal'
                                    | 'open_inquiry'
                                    | undefined) ??
                                  (selectedElement.componentKey === 'contact_band'
                                    ? 'open_inquiry'
                                    : 'navigate'),
                                href:
                                  typeof selectedElement.content.ctaHref === 'string'
                                    ? selectedElement.content.ctaHref
                                    : selectedElement.componentKey === 'hero'
                                      ? '/gallery'
                                      : '',
                                targetBlank: Boolean(selectedElement.settings.ctaTargetBlank),
                                sectionId:
                                  typeof selectedElement.settings.ctaSectionId === 'string'
                                    ? selectedElement.settings.ctaSectionId
                                    : undefined,
                                modalId:
                                  typeof selectedElement.settings.ctaModalId === 'string'
                                    ? selectedElement.settings.ctaModalId
                                    : undefined,
                              }}
                              modals={globalElements.filter((g) => g.slot === 'modal')}
                              pageAnchorIds={elements
                                .map((el) =>
                                  typeof el.settings?.anchorId === 'string'
                                    ? el.settings.anchorId
                                    : ''
                                )
                                .filter(Boolean)}
                              onChange={(nextAction) => {
                                const nextContent = {
                                  ...selectedElement.content,
                                  ctaHref: nextAction.href ?? '',
                                };
                                const nextSettings = {
                                  ...selectedElement.settings,
                                  ctaAction:
                                    nextAction.action === 'link' ? 'navigate' : nextAction.action,
                                  ctaTargetBlank: nextAction.targetBlank || undefined,
                                  ctaSectionId: nextAction.sectionId || undefined,
                                  ctaModalId: nextAction.modalId || undefined,
                                };
                                pushHistory(
                                  page,
                                  elements.map((item) =>
                                    item.id === selectedElement.id
                                      ? { ...item, content: nextContent, settings: nextSettings }
                                      : item
                                  )
                                );
                              }}
                              compact
                            />
                            {selectedElement.componentKey === 'hero' && (
                              <ActionSettingsEditor
                                title="Secondary Link Action"
                                value={{
                                  action:
                                    (selectedElement.settings.secondaryCtaAction as
                                      | 'navigate'
                                      | 'link'
                                      | 'scroll_section'
                                      | 'open_modal'
                                      | 'open_inquiry'
                                      | undefined) ?? 'scroll_section',
                                  href:
                                    typeof selectedElement.content.scrollCueHref === 'string'
                                      ? selectedElement.content.scrollCueHref
                                      : '#about',
                                  targetBlank: Boolean(
                                    selectedElement.settings.secondaryCtaTargetBlank
                                  ),
                                  sectionId:
                                    typeof selectedElement.settings.secondaryCtaSectionId ===
                                    'string'
                                      ? selectedElement.settings.secondaryCtaSectionId
                                      : typeof selectedElement.content.scrollCueHref === 'string'
                                        ? selectedElement.content.scrollCueHref.replace(/^#/, '')
                                        : 'about',
                                  modalId:
                                    typeof selectedElement.settings.secondaryCtaModalId === 'string'
                                      ? selectedElement.settings.secondaryCtaModalId
                                      : undefined,
                                }}
                                modals={globalElements.filter((g) => g.slot === 'modal')}
                                pageAnchorIds={elements
                                  .map((el) =>
                                    typeof el.settings?.anchorId === 'string'
                                      ? el.settings.anchorId
                                      : ''
                                  )
                                  .filter(Boolean)}
                                onChange={(nextAction) => {
                                  const nextContent = {
                                    ...selectedElement.content,
                                    scrollCueHref: nextAction.href ?? '#about',
                                  };
                                  const nextSettings = {
                                    ...selectedElement.settings,
                                    secondaryCtaAction:
                                      nextAction.action === 'link'
                                        ? 'navigate'
                                        : nextAction.action,
                                    secondaryCtaTargetBlank: nextAction.targetBlank || undefined,
                                    secondaryCtaSectionId: nextAction.sectionId || undefined,
                                    secondaryCtaModalId: nextAction.modalId || undefined,
                                  };
                                  pushHistory(
                                    page,
                                    elements.map((item) =>
                                      item.id === selectedElement.id
                                        ? { ...item, content: nextContent, settings: nextSettings }
                                        : item
                                    )
                                  );
                                }}
                                compact
                              />
                            )}
                          </div>
                        )}
                        <div className="flex items-center justify-between border border-dashed border-hairline bg-subtle px-3 py-2 text-[11px] text-ink-2">
                          <span>Want full control over markup?</span>
                          <button
                            type="button"
                            onClick={() => setInspectorTab('advanced')}
                            className="cursor-pointer font-medium text-accent-ink hover:underline"
                          >
                            Customize HTML →
                          </button>
                        </div>
                      </div>
                    )}

                    {inspectorTab === 'layout' && (
                      <div className="grid gap-5">
                        <ElementThemeEditor
                          value={
                            selectedElement.settings.themeOverride as
                              | ElementThemeOverride
                              | undefined
                          }
                          onChange={(themeOverride) =>
                            updateSelectedSetting('themeOverride', themeOverride)
                          }
                        />

                        {DYNAMIC_PRODUCT_KEYS.has(selectedElement.componentKey) && (
                          <ProductQueryBuilder
                            value={
                              selectedElement.settings.dataSource as
                                | ProductDataSourceConfig
                                | undefined
                            }
                            showPagination={selectedElement.componentKey === 'catalog_gallery'}
                            defaultQueryVarsEnabled={
                              selectedElement.componentKey === 'catalog_gallery'
                            }
                            onChange={(nextDs) =>
                              replaceSelectedSettings({
                                ...selectedElement.settings,
                                dataSource: nextDs,
                                ...(selectedElement.componentKey === 'catalog_gallery'
                                  ? {
                                      enablePagination: nextDs.enablePagination,
                                      pageSize: nextDs.pageSize,
                                    }
                                  : {}),
                              })
                            }
                          />
                        )}

                        {selectedTypeDef &&
                        selectedTypeDef.configurationSchema.settings.length > 0 ? (
                          <SchemaFieldRenderer
                            fields={selectedTypeDef.configurationSchema.settings}
                            values={selectedElement.settings}
                            onChange={updateSelectedSetting}
                          />
                        ) : (
                          !DYNAMIC_PRODUCT_KEYS.has(selectedElement.componentKey) && (
                            <p className="border border-dashed border-hairline bg-subtle p-4 text-xs text-ink-3">
                              This section uses the showroom&apos;s built-in layout rules. Use the{' '}
                              <strong>Content</strong> tab to edit its text and imagery.
                            </p>
                          )
                        )}
                      </div>
                    )}

                    {inspectorTab === 'advanced' && (
                      <div className="grid gap-4">
                        <BlueprintHtmlEditor
                          componentKey={selectedElement.componentKey}
                          content={selectedElement.content}
                          settings={selectedElement.settings}
                          onChangeSettings={replaceSelectedSettings}
                        />
                        <CustomCssEditor
                          componentKey={selectedElement.componentKey}
                          value={
                            typeof selectedElement.settings.customCss === 'string'
                              ? selectedElement.settings.customCss
                              : ''
                          }
                          onChange={(css) => updateSelectedSetting('customCss', css)}
                          compact
                        />

                        <div className="flex items-center justify-between border border-hairline bg-subtle px-3 py-2.5">
                          <span className="text-[11px] text-ink-2">Reuse on other pages?</span>
                          <button
                            type="button"
                            onClick={() => void promoteSelectedToGlobal()}
                            className="cursor-pointer text-xs font-medium text-accent-ink underline"
                          >
                            Save as Reusable Section
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Dedicated Hide vs Delete Danger Zone */}
                <div className="flex flex-wrap gap-2 border-t border-hairline pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      pushHistory(
                        page,
                        elements.map((item) =>
                          item.id === selectedElement.id
                            ? { ...item, isEnabled: !item.isEnabled }
                            : item
                        )
                      )
                    }
                    className="inline-flex h-9 min-w-[125px] flex-1 cursor-pointer items-center justify-center gap-1.5 border border-control bg-surface px-2.5 text-xs font-medium text-heading hover:border-gold"
                  >
                    {selectedElement.isEnabled ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5 shrink-0" /> Hide Section
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5 shrink-0" /> Show Section
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteElement(selectedElement)}
                    className="inline-flex h-9 min-w-[125px] flex-1 cursor-pointer items-center justify-center gap-1.5 border border-error/50 bg-error/8 px-2.5 text-xs font-medium text-error hover:bg-error hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5 shrink-0" />
                    Delete Section
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-hairline px-4 pt-3">
                <p className="text-xs font-semibold text-heading">Page Settings &amp; Overrides</p>
                <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs">
                  {(
                    [
                      ['general', 'General'],
                      ['seo', 'SEO'],
                      ['overrides', 'Overrides'],
                      ['scripts', 'Custom JS'],
                      ['revisions', 'History'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPageSettingsTab(key)}
                      className={`shrink-0 cursor-pointer pb-2 font-medium transition-colors ${
                        pageSettingsTab === key
                          ? 'border-b-2 border-[#B53555] text-heading'
                          : 'text-ink-3 hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-4">
                {pageSettingsTab === 'general' && (
                  <>
                    <div className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">Page Name</label>
                      <input
                        value={page.name}
                        onChange={(e) => pushHistory({ ...page, name: e.target.value }, elements)}
                        className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">Page Address (URL)</label>
                      <input
                        value={page.slug}
                        onChange={(e) => {
                          const nextSlug = e.target.value;
                          const hasDynamicSeg = isDynamicSlugPattern(nextSlug);
                          pushHistory(
                            {
                              ...page,
                              slug: nextSlug,
                              ...(hasDynamicSeg
                                ? {
                                    dataSource: {
                                      enabled: true,
                                      entity: page.dataSource?.entity ?? 'product',
                                      paramName: extractDynamicParamName(nextSlug),
                                      previewSlug:
                                        page.dataSource?.previewSlug ??
                                        catalogProducts[0]?.slug ??
                                        'hermes-kelly-25-red-calfskin',
                                    },
                                  }
                                : {}),
                            },
                            elements
                          );
                        }}
                        placeholder={isDynamicPage ? '/testpage/:slug' : '/about'}
                        className="h-9 border border-control bg-surface px-2.5 font-mono text-xs text-ink focus:border-rose focus:outline-none"
                      />
                    </div>

                    {/* Dynamic Page Data Source (:slug) */}
                    {page.slug !== '/' && page.slug !== '/404' && (
                      <div className="grid gap-3 border border-hairline bg-subtle p-3.5">
                        <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-heading">
                            <Database className="h-3.5 w-3.5 text-gold-ink" aria-hidden="true" />
                            Dynamic Page Data Source
                          </span>
                          <input
                            type="checkbox"
                            checked={isDynamicPage}
                            onChange={(e) => {
                              const enable = e.target.checked;
                              const nextSlug = enable
                                ? ensureDynamicSlugPattern(page.slug)
                                : stripDynamicSlugPattern(page.slug);
                              pushHistory(
                                {
                                  ...page,
                                  slug: nextSlug,
                                  dataSource: enable
                                    ? {
                                        enabled: true,
                                        entity: page.dataSource?.entity ?? 'product',
                                        paramName: extractDynamicParamName(nextSlug),
                                        previewSlug:
                                          page.dataSource?.previewSlug ??
                                          catalogProducts[0]?.slug ??
                                          'hermes-kelly-25-red-calfskin',
                                      }
                                    : {
                                        enabled: false,
                                        entity: page.dataSource?.entity ?? 'product',
                                        paramName: page.dataSource?.paramName ?? 'slug',
                                        previewSlug: page.dataSource?.previewSlug,
                                      },
                                },
                                elements
                              );
                            }}
                            className="h-4 w-4 accent-[#B53555]"
                          />
                        </label>
                        <p className="text-[11px] leading-relaxed text-ink-3">
                          Turn on to make this a dynamic <code className="font-mono text-heading">:slug</code>{' '}
                          route (e.g. <code className="font-mono text-heading">/testpage/:slug</code>).
                          Elements like <strong>Single Bag Spotlight</strong>,{' '}
                          <strong>Product Details</strong>, and <strong>Custom Element</strong> will
                          automatically load the matching handbag from the URL.
                        </p>

                        {isDynamicPage && (
                          <div className="grid gap-3 border-t border-hairline pt-3">
                            <div className="grid gap-1">
                              <label className="text-[11px] font-medium text-heading">
                                Data Source Entity
                              </label>
                              <select
                                value={page.dataSource?.entity ?? 'product'}
                                onChange={(e) =>
                                  pushHistory(
                                    {
                                      ...page,
                                      dataSource: {
                                        enabled: true,
                                        entity: e.target.value as 'product',
                                        paramName:
                                          page.dataSource?.paramName ??
                                          extractDynamicParamName(page.slug),
                                        previewSlug:
                                          page.dataSource?.previewSlug ??
                                          catalogProducts[0]?.slug,
                                      },
                                    },
                                    elements
                                  )
                                }
                                className="h-8 border border-control bg-surface px-2 text-xs text-ink focus:border-rose focus:outline-none"
                              >
                                <option value="product">Handbag Listing (Product by :slug)</option>
                              </select>
                            </div>

                            {catalogProducts.length > 0 && (
                              <div className="grid gap-1">
                                <label className="text-[11px] font-medium text-heading">
                                  Preview Bag in Editor
                                </label>
                                <select
                                  value={previewProduct?.slug ?? ''}
                                  onChange={(e) =>
                                    pushHistory(
                                      {
                                        ...page,
                                        dataSource: {
                                          enabled: true,
                                          entity: page.dataSource?.entity ?? 'product',
                                          paramName:
                                            page.dataSource?.paramName ??
                                            extractDynamicParamName(page.slug),
                                          previewSlug: e.target.value,
                                        },
                                      },
                                      elements
                                    )
                                  }
                                  className="h-8 border border-control bg-surface px-2 text-xs text-ink focus:border-rose focus:outline-none"
                                >
                                  {catalogProducts.map((prod) => (
                                    <option key={prod.id} value={prod.slug}>
                                      {prod.fullName}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            )}

                            <div className="grid gap-1">
                              <span className="text-[11px] font-medium text-heading">
                                Live Example URL
                              </span>
                              <div className="flex items-center gap-1.5">
                                <code className="min-w-0 flex-1 truncate border border-hairline bg-surface px-2 py-1.5 font-mono text-[10px] text-ink-2">
                                  {buildDynamicPreviewPath(
                                    page.slug,
                                    previewProduct?.slug ?? 'hermes-kelly-25-red-calfskin'
                                  )}
                                </code>
                                {page.status === 'published' && (
                                  <a
                                    href={buildDynamicPreviewPath(
                                      page.slug,
                                      previewProduct?.slug ?? 'hermes-kelly-25-red-calfskin'
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Open live example"
                                    className="inline-grid h-7 w-7 shrink-0 place-items-center border border-control bg-surface text-heading hover:border-rose hover:text-accent-ink"
                                  >
                                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">Header Presentation</label>
                      <select
                        value={page.pageVariant}
                        onChange={(e) =>
                          pushHistory(
                            { ...page, pageVariant: e.target.value as 'home' | 'inner' },
                            elements
                          )
                        }
                        className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                      >
                        <option value="inner">Standard Inner Page</option>
                        <option value="home">Full-Bleed Campaign Hero</option>
                      </select>
                    </div>
                  </>
                )}

                {pageSettingsTab === 'seo' && (
                  <>
                    <SeoPreviewCard
                      siteUrl={siteSettings?.siteUrl ?? 'https://pursetime.example.com'}
                      path={
                        isDynamicPage
                          ? buildDynamicPreviewPath(
                              page.slug,
                              previewProduct?.slug ?? 'hermes-kelly-25-red-calfskin'
                            )
                          : page.slug
                      }
                      metaTitle={page.seoMetadata.title}
                      metaDescription={page.seoMetadata.description}
                      ogImage={page.seoMetadata.ogImage}
                    />
                    <div className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">Meta Title</label>
                      <input
                        value={page.seoMetadata.title}
                        onChange={(e) =>
                          pushHistory(
                            {
                              ...page,
                              title: e.target.value,
                              seoMetadata: { ...page.seoMetadata, title: e.target.value },
                            },
                            elements
                          )
                        }
                        className="h-9 border border-control bg-surface px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">Meta Description</label>
                      <textarea
                        rows={3}
                        value={page.seoMetadata.description}
                        onChange={(e) =>
                          pushHistory(
                            {
                              ...page,
                              description: e.target.value,
                              seoMetadata: { ...page.seoMetadata, description: e.target.value },
                            },
                            elements
                          )
                        }
                        className="w-full resize-y border border-control bg-surface p-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                      />
                    </div>
                  </>
                )}

                {pageSettingsTab === 'overrides' && (
                  <>
                    <p className="text-xs leading-relaxed text-ink-2">
                      Override site-wide settings for <strong>{page.name}</strong> only—updates the
                      live preview immediately.
                    </p>
                    <OverrideControl
                      slotLabel="Navigation Bar (Header)"
                      slot="header"
                      value={page.overrides?.header}
                      globalOptions={globalElements}
                      onChange={(header) =>
                        pushHistory(
                          { ...page, overrides: { ...page.overrides, header } },
                          elements
                        )
                      }
                    />
                    <OverrideControl
                      slotLabel="Mobile / Side Menu"
                      slot="menu"
                      value={page.overrides?.menu}
                      globalOptions={globalElements}
                      onChange={(menu) =>
                        pushHistory({ ...page, overrides: { ...page.overrides, menu } }, elements)
                      }
                    />
                    <OverrideControl
                      slotLabel="Footer"
                      slot="footer"
                      value={page.overrides?.footer}
                      globalOptions={globalElements}
                      onChange={(footer) =>
                        pushHistory(
                          { ...page, overrides: { ...page.overrides, footer } },
                          elements
                        )
                      }
                    />
                    <PageModalTriggersPanel
                      disableGlobalModalTriggers={Boolean(
                        page.overrides?.disableGlobalModalTriggers
                      )}
                      onToggleDisableGlobal={(disableGlobalModalTriggers) =>
                        pushHistory(
                          {
                            ...page,
                            overrides: {
                              ...page.overrides,
                              disableGlobalModalTriggers,
                            },
                          },
                          elements
                        )
                      }
                      triggers={page.overrides?.modalTriggers ?? []}
                      onChangeTriggers={(modalTriggers) =>
                        pushHistory(
                          {
                            ...page,
                            overrides: {
                              ...page.overrides,
                              modalTriggers,
                            },
                          },
                          elements
                        )
                      }
                      modals={globalElements.filter((g) => g.slot === 'modal')}
                      pageAnchorIds={elements
                        .map((el) =>
                          typeof el.settings?.anchorId === 'string' ? el.settings.anchorId : ''
                        )
                        .filter(Boolean)}
                    />
                    <label className="flex cursor-pointer items-center justify-between gap-3 border border-hairline bg-subtle p-3 text-xs">
                      <span className="font-medium text-heading">
                        Disable global website scripts on this page
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(page.overrides?.disableGlobalScripts)}
                        onChange={(e) =>
                          pushHistory(
                            {
                              ...page,
                              overrides: {
                                ...page.overrides,
                                disableGlobalScripts: e.target.checked,
                              },
                            },
                            elements
                          )
                        }
                        className="h-4 w-4 accent-[#B53555]"
                      />
                    </label>
                  </>
                )}

                {pageSettingsTab === 'scripts' && (
                  <>
                    {!canEditCustomJs ? (
                      <div className="flex items-start gap-2.5 border border-hairline bg-subtle p-3.5 text-xs text-ink-2">
                        <Lock className="mt-0.5 h-4 w-4 shrink-0 text-gold-ink" />
                        <p>
                          Custom JavaScript editing is restricted to the <strong>Admin</strong> role.
                        </p>
                      </div>
                    ) : (
                      <>
                        <PageModalTriggersPanel
                      disableGlobalModalTriggers={Boolean(
                        page.overrides?.disableGlobalModalTriggers
                      )}
                      onToggleDisableGlobal={(disableGlobalModalTriggers) =>
                        pushHistory(
                          {
                            ...page,
                            overrides: {
                              ...page.overrides,
                              disableGlobalModalTriggers,
                            },
                          },
                          elements
                        )
                      }
                      triggers={page.overrides?.modalTriggers ?? []}
                      onChangeTriggers={(modalTriggers) =>
                        pushHistory(
                          {
                            ...page,
                            overrides: {
                              ...page.overrides,
                              modalTriggers,
                            },
                          },
                          elements
                        )
                      }
                      modals={globalElements.filter((g) => g.slot === 'modal')}
                      pageAnchorIds={elements
                        .map((el) =>
                          typeof el.settings?.anchorId === 'string' ? el.settings.anchorId : ''
                        )
                        .filter(Boolean)}
                    />
                    <label className="flex cursor-pointer items-center justify-between gap-3 border border-hairline bg-subtle p-3 text-xs">
                          <span className="font-medium text-heading">
                            Enable page-specific Custom JS
                          </span>
                          <input
                            type="checkbox"
                            checked={Boolean(page.customScripts?.enabled)}
                            onChange={(e) =>
                              pushHistory(
                                {
                                  ...page,
                                  customScripts: {
                                    ...page.customScripts,
                                    enabled: e.target.checked,
                                  },
                                },
                                elements
                              )
                            }
                            className="h-4 w-4 accent-[#B53555]"
                          />
                        </label>
                        <div className="grid gap-1.5">
                          <label className="text-xs font-medium text-heading">Head Script</label>
                          <textarea
                            rows={5}
                            spellCheck={false}
                            value={page.customScripts?.head ?? ''}
                            onChange={(e) =>
                              pushHistory(
                                {
                                  ...page,
                                  customScripts: {
                                    enabled: page.customScripts?.enabled ?? false,
                                    ...page.customScripts,
                                    head: e.target.value,
                                  },
                                },
                                elements
                              )
                            }
                            className="w-full resize-y border border-control bg-[#1A1918] p-2.5 font-mono text-[11px] text-[#F2EDE4]"
                          />
                        </div>
                        <div className="grid gap-1.5">
                          <label className="text-xs font-medium text-heading">Body-End Script</label>
                          <textarea
                            rows={5}
                            spellCheck={false}
                            value={page.customScripts?.bodyEnd ?? ''}
                            onChange={(e) =>
                              pushHistory(
                                {
                                  ...page,
                                  customScripts: {
                                    enabled: page.customScripts?.enabled ?? false,
                                    ...page.customScripts,
                                    bodyEnd: e.target.value,
                                  },
                                },
                                elements
                              )
                            }
                            className="w-full resize-y border border-control bg-[#1A1918] p-2.5 font-mono text-[11px] text-[#F2EDE4]"
                          />
                        </div>
                      </>
                    )}
                  </>
                )}

                {pageSettingsTab === 'revisions' && (
                  <div className="grid gap-2">
                    {revisions.length === 0 ? (
                      <p className="text-xs text-ink-3">No published revisions yet.</p>
                    ) : (
                      revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="flex items-center justify-between border border-hairline bg-subtle p-3 text-xs"
                        >
                          <div>
                            <p className="inline-flex items-center gap-1.5 font-medium text-heading">
                              <History className="h-3.5 w-3.5 text-gold-ink" />
                              Revision #{rev.revisionNumber}
                            </p>
                            <p className="mt-0.5 text-[11px] text-ink-3">
                              {new Date(rev.createdAt).toLocaleString()} · {rev.createdBy}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              pushHistory(rev.pageSnapshot.page, rev.pageSnapshot.elements);
                              showToast(`Restored Revision #${rev.revisionNumber}`);
                            }}
                            className="cursor-pointer border border-control bg-surface px-2.5 py-1 text-[11px] font-medium text-heading hover:border-rose"
                          >
                            Restore
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Modal Element Picker + Visual Element Builder */}
      <ElementPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        elementTypes={elementTypes}
        presets={presets}
        globalElements={globalElements}
        onSelectType={addElementFromType}
        onSelectPreset={addElementFromPreset}
        onSelectGlobal={addGlobalSection}
        onCreatedPreset={(p) => setPresets((prev) => [...prev, p])}
        onCreatedGlobal={(g) => setGlobalElements((prev) => [...prev, g])}
      />
    </div>
  );
};
