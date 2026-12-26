import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Code2,
  Eye,
  Globe,
  Layers,
  LayoutTemplate,
  MessageSquare,
  PanelBottom,
  PanelRight,
  Plus,
  Save,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { CustomHtmlSlot } from '../../components/common/CustomHtmlSlot';
import { ScopedElementFrame } from '../../components/common/ScopedElementFrame';
import { SectionWithHtmlOverride } from '../../components/common/SectionWithHtmlOverride';
import { Footer } from '../../components/layout/Footer';
import { Header } from '../../components/layout/Header';
import { isRegisteredComponentKey } from '../../registry/sectionRegistry';
import type {
  EffectiveFooterConfig,
  EffectiveHeaderConfig,
} from '../../shared/resolvePageShell';
import type {
  BrandLogoConfig,
  ElementThemeOverride,
  ElementTypeDefinition,
  GlobalElementRecord,
  ModalTriggerRule,
  ProductDataSourceConfig,
  ShellSlot,
  SingleProductDataSourceConfig,
} from '../../types/cms';
import type { ActionBehavior, NavLinkGroup, NavLinkItem } from '../../types/site';
import { shortTriggerBadge } from '../../utils/modalTriggers';
import { useAdminDialog } from '../components/AdminDialogContext';
import { BlueprintHtmlEditor } from '../components/BlueprintHtmlEditor';
import { CustomCssEditor } from '../components/CustomCssEditor';
import { CustomElementInspector } from '../components/CustomElementInspector';
import { ElementThemeEditor } from '../components/ElementThemeEditor';
import { LogoConfigEditor } from '../components/LogoConfigEditor';
import { ModalEditor, ModalLivePreview } from '../components/ModalEditor';
import { NestedLinkListEditor } from '../components/NestedLinkListEditor';
import { ProductQueryBuilder } from '../components/ProductQueryBuilder';
import {
  DualThemePreviewStage,
  PreviewThemeToggle,
  PreviewViewportToggle,
  type PreviewThemeMode,
  type PreviewViewport,
} from '../components/ResponsivePreviewFrame';
import { SchemaFieldRenderer } from '../components/SchemaFieldRenderer';
import { SideMenuEditor, SideMenuLivePreview } from '../components/SideMenuEditor';
import { SingleProductSourceEditor } from '../components/SingleProductSourceEditor';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';

const DYNAMIC_PRODUCT_KEYS = new Set([
  'featured_carousel',
  'catalog_gallery',
  'product_detail',
  'new_arrivals_grid',
]);
const SINGLE_PRODUCT_KEYS = new Set(['spotlight_piece']);

const SLOT_TABS: Array<{
  slot: ShellSlot;
  label: string;
  createLabel: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    slot: 'header',
    label: 'Headers',
    createLabel: 'New Header',
    description: 'Configure the site default navigation bar, custom logos, nested dropdowns, and per-page variants.',
    icon: LayoutTemplate,
  },
  {
    slot: 'menu',
    label: 'Side / Mobile Menu',
    createLabel: 'New Side Menu',
    description: 'Dedicated Side Menu Editor: customize the site default menu, presentation layout, colors, logos, nested dropdown groups, and drawer variants.',
    icon: PanelRight,
  },
  {
    slot: 'footer',
    label: 'Footers',
    createLabel: 'New Footer',
    description: 'Manage the site default footer, brand logo handling, link columns, legal copy, and minimal campaign variants.',
    icon: PanelBottom,
  },
  {
    slot: 'modal',
    label: 'Modals',
    createLabel: 'New Modal',
    description: 'Create and manage popup modals (forms, guides, notices, or custom HTML) triggerable from any button or menu link.',
    icon: MessageSquare,
  },
  {
    slot: 'section',
    label: 'Reusable Sections',
    createLabel: 'New Reusable Section',
    description: 'Build sections you can reuse across multiple pages and edit from one place.',
    icon: Layers,
  },
];

function isValidSlot(raw: string | null): raw is ShellSlot {
  return raw === 'header' || raw === 'menu' || raw === 'footer' || raw === 'section' || raw === 'modal';
}

function normalizeNavAction(raw: unknown): ActionBehavior | undefined {
  if (
    raw === 'navigate' ||
    raw === 'scroll_section' ||
    raw === 'open_modal' ||
    raw === 'open_inquiry'
  ) {
    return raw;
  }
  return undefined;
}

function asNavLinks(raw: unknown): NavLinkItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const nested = Array.isArray(obj.children) ? asNavLinks(obj.children) : undefined;
    return {
      label: typeof obj.label === 'string' ? obj.label : '',
      href: typeof obj.href === 'string' ? obj.href : '/',
      action: normalizeNavAction(obj.action),
      targetBlank: typeof obj.targetBlank === 'boolean' ? obj.targetBlank : undefined,
      sectionId: typeof obj.sectionId === 'string' && obj.sectionId ? obj.sectionId : undefined,
      modalId: typeof obj.modalId === 'string' && obj.modalId ? obj.modalId : undefined,
      badge: typeof obj.badge === 'string' && obj.badge ? obj.badge : undefined,
      children: nested && nested.length > 0 ? nested : undefined,
    };
  });
}

function asLinkGroups(raw: unknown): NavLinkGroup[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((grp) => {
    const obj = (grp && typeof grp === 'object' ? grp : {}) as Record<string, unknown>;
    return {
      heading: typeof obj.heading === 'string' ? obj.heading : '',
      links: asNavLinks(obj.links),
    };
  });
}

function asLogo(raw: unknown): BrandLogoConfig | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  return raw as BrandLogoConfig;
}

function getCustomHtmlStarterForSlot(slot: ShellSlot): {
  htmlTemplate: string;
  customCss: string;
} {
  if (slot === 'header') {
    return {
      htmlTemplate: `<div class="pt-custom-header">
  <a href="/" class="pt-ch-brand">{{sectionTitle}}</a>
  <nav class="pt-ch-nav">
    <a href="/gallery">All Bags</a>
    <a href="/about">About Us</a>
    <button type="button" data-cms-inquire="general" class="pt-ch-cta">Contact</button>
  </nav>
</div>`,
      customCss: `.pt-custom-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1.5rem;
  max-width: 1240px;
  margin: 0.75rem auto 0;
  padding: 0.85rem 1.5rem;
  border-radius: 20px;
  background: rgba(250, 248, 245, 0.96);
  border: 1px solid rgba(180, 124, 46, 0.35);
  color: #122A55;
}
.pt-ch-brand {
  font-family: var(--font-script), serif;
  font-size: 1.75rem;
  line-height: 1;
}
.pt-ch-nav {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  font-size: 0.9rem;
}
.pt-ch-cta {
  padding: 0.45rem 1rem;
  background: #122A55;
  color: #FFFFFF;
  cursor: pointer;
}
.pt-ch-cta:hover {
  background: #B53555;
}`,
    };
  }
  if (slot === 'footer') {
    return {
      htmlTemplate: `<div class="pt-custom-footer">
  <div class="pt-cf-inner">
    <div>
      <p class="pt-cf-brand">{{sectionTitle}}</p>
      <p class="pt-cf-note">Handbag showroom and direct email inquiries.</p>
    </div>
    <div class="pt-cf-links">
      <a href="/gallery">All Bags</a>
      <a href="/about">About Us</a>
      <button type="button" data-cms-inquire="general">Contact</button>
    </div>
  </div>
</div>`,
      customCss: `.pt-custom-footer {
  background: #122A55;
  color: #FAF8F5;
  padding: 3rem 1.5rem;
  border-top: 1px solid rgba(180, 124, 46, 0.35);
}
.pt-cf-inner {
  max-width: 1240px;
  margin: 0 auto;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1.5rem;
}
.pt-cf-brand {
  font-family: var(--font-script), serif;
  font-size: 2rem;
  line-height: 1;
}
.pt-cf-note {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: #D4DCE8;
}
.pt-cf-links {
  display: flex;
  gap: 1.5rem;
  font-size: 0.9rem;
}`,
    };
  }
  if (slot === 'modal') {
    return {
      htmlTemplate: `<div class="pt-custom-modal">
  <div class="pt-cmod-head">
    <h2 class="pt-cmod-title">{{sectionTitle}}</h2>
    <button type="button" data-cms-close-menu class="pt-cmod-close">Close</button>
  </div>
  <p class="pt-cmod-body">Add your custom popup message, sizing table, or interactive form here.</p>
  <button type="button" data-cms-inquire="general" class="pt-cmod-cta">Send an inquiry</button>
</div>`,
      customCss: `.pt-custom-modal {
  padding: 2rem;
  background: var(--surface);
  color: var(--ink);
}
.pt-cmod-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--hairline);
  padding-bottom: 1rem;
  margin-bottom: 1.25rem;
}
.pt-cmod-title {
  font-family: var(--font-script), serif;
  font-size: 2.25rem;
  color: var(--heading);
}
.pt-cmod-close {
  border: 1px solid var(--control-line);
  padding: 0.4rem 0.85rem;
  font-size: 0.75rem;
  cursor: pointer;
}
.pt-cmod-body {
  font-size: 0.95rem;
  line-height: 1.65;
  color: var(--ink-2);
}
.pt-cmod-cta {
  margin-top: 1.5rem;
  background: var(--btn-bg);
  color: var(--btn-ink);
  padding: 0.75rem 1.5rem;
  font-size: 0.875rem;
  cursor: pointer;
}`,
    };
  }
  if (slot === 'menu') {
    return {
      htmlTemplate: `<div class="pt-custom-menu">
  <div class="pt-cm-top">
    <span class="pt-cm-brand">{{sectionTitle}}</span>
    <button type="button" data-cms-close-menu class="pt-cm-close">Close</button>
  </div>
  <nav class="pt-cm-links">
    <a href="/">Home</a>
    <a href="/gallery">All Bags</a>
    <a href="/about">About Us</a>
    <button type="button" data-cms-inquire="general">Contact Us</button>
  </nav>
</div>`,
      customCss: `.pt-custom-menu {
  padding: 2rem;
  min-height: 100%;
  background: #122A55;
  color: #FAF8F5;
}
.pt-cm-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.16);
  padding-bottom: 1rem;
}
.pt-cm-brand {
  font-family: var(--font-script), serif;
  font-size: 2rem;
}
.pt-cm-close {
  border: 1px solid rgba(255, 255, 255, 0.3);
  padding: 0.4rem 0.9rem;
  cursor: pointer;
}
.pt-cm-links {
  display: grid;
  gap: 1rem;
  margin-top: 2rem;
  font-size: 1.5rem;
  text-align: left;
}`,
    };
  }
  return {
    htmlTemplate: `<section class="pt-custom-block">
  <div class="pt-cb-inner">
    <h2 class="pt-cb-title">{{sectionTitle}}</h2>
    <p class="pt-cb-copy">Write any custom HTML layout and style it with scoped CSS below.</p>
    <button type="button" data-cms-inquire="general" class="pt-cb-btn">Send an inquiry</button>
  </div>
</section>`,
    customCss: `.pt-custom-block {
  padding: 4rem 1.5rem;
  background: #FAF8F5;
  border-top: 1px solid rgba(26, 25, 24, 0.1);
  border-bottom: 1px solid rgba(26, 25, 24, 0.1);
}
.pt-cb-inner {
  max-width: 1200px;
  margin: 0 auto;
}
.pt-cb-title {
  font-family: var(--font-script), serif;
  font-size: clamp(2.5rem, 4vw, 3.75rem);
  color: #122A55;
}
.pt-cb-copy {
  margin-top: 1rem;
  max-width: 48ch;
  color: #4E4A45;
}
.pt-cb-btn {
  margin-top: 1.5rem;
  padding: 0.75rem 1.5rem;
  background: #122A55;
  color: #FFFFFF;
  cursor: pointer;
}`,
  };
}

/** Interactive live visual preview for Header, Side Menu, Footer, or Shared Section */
const GlobalElementLivePreview: React.FC<{ item: GlobalElementRecord }> = ({ item }) => {
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [themeMode, setThemeMode] = useState<PreviewThemeMode>('both');
  const [headerScrolled, setHeaderScrolled] = useState(false);

  const customCss =
    typeof item.settings?.customCss === 'string' ? item.settings.customCss : undefined;
  const themeOverride =
    item.settings?.themeOverride && typeof item.settings.themeOverride === 'object'
      ? (item.settings.themeOverride as ElementThemeOverride)
      : undefined;

  if (item.slot === 'menu') {
    return <SideMenuLivePreview item={item} />;
  }

  if (item.slot === 'modal') {
    return <ModalLivePreview item={item} />;
  }

  const toolbar = (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <PreviewViewportToggle value={viewport} onChange={setViewport} compact />
        <PreviewThemeToggle value={themeMode} onChange={setThemeMode} compact />
      </div>
      {item.slot === 'header' && (
        <div className="inline-flex border border-hairline bg-subtle p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setHeaderScrolled(false)}
            className={`h-6 cursor-pointer px-2 ${
              !headerScrolled ? 'bg-surface font-medium text-heading' : 'text-ink-3 hover:text-ink'
            }`}
          >
            Top of page
          </button>
          <button
            type="button"
            onClick={() => setHeaderScrolled(true)}
            className={`h-6 cursor-pointer px-2 ${
              headerScrolled ? 'bg-surface font-medium text-heading' : 'text-ink-3 hover:text-ink'
            }`}
          >
            Scrolled bar
          </button>
        </div>
      )}
    </div>
  );

  if (item.componentKey === 'custom_element' && item.slot !== 'section') {
    const html = typeof item.content.htmlTemplate === 'string' ? item.content.htmlTemplate : '';
    const title =
      typeof item.content.title === 'string' && item.content.title.trim()
        ? item.content.title
        : typeof item.content.brandName === 'string' && item.content.brandName.trim()
          ? item.content.brandName
          : 'Purse TIME';
    return (
      <div>
        {toolbar}
        <DualThemePreviewStage
          viewport={viewport}
          themeMode={themeMode}
          height={280}
          title={`Preview: ${item.name}`}
        >
          <ScopedElementFrame
            instanceId={`global-preview-${item.id}`}
            customCss={customCss}
            themeOverride={themeOverride}
          >
            <div className="min-h-full bg-bg p-4">
              <CustomHtmlSlot html={html} title={title} previewOnly />
            </div>
          </ScopedElementFrame>
        </DualThemePreviewStage>
      </div>
    );
  }

  if (item.slot === 'header') {
    const headerCfg: EffectiveHeaderConfig = {
      visible: true,
      source: 'global',
      label: item.name,
      brandName:
        typeof item.content.brandName === 'string' && item.content.brandName.trim()
          ? item.content.brandName
          : undefined,
      logo: asLogo(item.content.logo),
      topStart: asNavLinks(item.content.topStart),
      topEnd: asNavLinks(item.content.topEnd),
      showMenuButton: item.settings.showMenuButton !== false,
      customCss,
      themeOverride,
    };

    return (
      <div>
        {toolbar}
        <DualThemePreviewStage
          viewport={viewport}
          themeMode={themeMode}
          height={260}
          title={`Header preview: ${item.name}`}
        >
          <div className="min-h-[260px] bg-hero">
            <ScopedElementFrame
              instanceId={`global-preview-${item.id}`}
              customCss={customCss}
              themeOverride={themeOverride}
            >
              <Header
                pageVariant="home"
                overrideConfig={headerCfg}
                forceFloating={headerScrolled}
                staticPosition
              />
            </ScopedElementFrame>
            <p className="px-6 pt-8 text-center font-sans text-[11px] text-hero-ink-2">
              Click any link with a chevron (▾) to test its dropdown menu.
            </p>
          </div>
        </DualThemePreviewStage>
      </div>
    );
  }

  if (item.slot === 'footer') {
    const footerCfg: EffectiveFooterConfig = {
      visible: true,
      source: 'global',
      label: item.name,
      brandName:
        typeof item.content.brandName === 'string' && item.content.brandName.trim()
          ? item.content.brandName
          : undefined,
      logo: asLogo(item.content.logo),
      footerTagline:
        typeof item.content.footerTagline === 'string' ? item.content.footerTagline : undefined,
      copyright: typeof item.content.copyright === 'string' ? item.content.copyright : undefined,
      disclaimer:
        typeof item.content.disclaimer === 'string' ? item.content.disclaimer : undefined,
      footerGroups: asLinkGroups(item.content.footerGroups),
      customCss,
      themeOverride,
    };

    return (
      <div>
        {toolbar}
        <DualThemePreviewStage
          viewport={viewport}
          themeMode={themeMode}
          height={360}
          title={`Footer preview: ${item.name}`}
        >
          <ScopedElementFrame
            instanceId={`global-preview-${item.id}`}
            customCss={customCss}
            themeOverride={themeOverride}
          >
            <Footer overrideConfig={footerCfg} />
          </ScopedElementFrame>
        </DualThemePreviewStage>
      </div>
    );
  }

  if (!isRegisteredComponentKey(item.componentKey)) {
    return (
      <div className="flex h-36 items-center justify-center border border-hairline bg-subtle text-xs text-ink-3">
        Live preview unavailable for component &ldquo;{item.componentKey}&rdquo;
      </div>
    );
  }

  return (
    <div>
      {toolbar}
      <DualThemePreviewStage
        viewport={viewport}
        themeMode={themeMode}
        height={500}
        title={`Section preview: ${item.name}`}
      >
        <div className="bg-bg font-serif text-ink">
          <ScopedElementFrame
            instanceId={`global-preview-${item.id}`}
            customCss={customCss}
            themeOverride={themeOverride}
          >
            <SectionWithHtmlOverride
              componentKey={item.componentKey}
              instanceId={`global-preview-${item.id}`}
              content={item.content}
              settings={item.settings}
            />
          </ScopedElementFrame>
        </div>
      </DualThemePreviewStage>
    </div>
  );
};

interface LinkGroupsEditorProps {
  title: string;
  groups: NavLinkGroup[];
  onChange: (next: NavLinkGroup[]) => void;
}

const LinkGroupsEditor: React.FC<LinkGroupsEditorProps> = ({ title, groups, onChange }) => (
  <div className="grid gap-3">
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold text-heading">{title}</span>
      <button
        type="button"
        onClick={() =>
          onChange([
            ...groups,
            {
              heading: 'New Column',
              links: [{ label: 'Collections', href: '/gallery' }],
            },
          ])
        }
        className="inline-flex h-7 cursor-pointer items-center gap-1 border border-control bg-surface px-2.5 text-[11px] font-medium text-heading hover:border-rose"
      >
        <Plus className="h-3 w-3" />
        Add Column
      </button>
    </div>

    {groups.map((group, gIdx) => (
      <div key={gIdx} className="grid gap-3 border border-hairline bg-bg p-3.5">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={group.heading}
            onChange={(e) =>
              onChange(groups.map((g, i) => (i === gIdx ? { ...g, heading: e.target.value } : g)))
            }
            placeholder="Column Heading"
            aria-label="Column heading"
            className="h-8 flex-1 border border-control bg-surface px-2.5 text-xs font-medium text-heading focus:border-rose focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onChange(groups.filter((_, i) => i !== gIdx))}
            className="inline-flex h-8 cursor-pointer items-center gap-1 border border-hairline px-2.5 text-[11px] text-ink-3 hover:border-error hover:text-error"
          >
            <Trash2 className="h-3 w-3" />
            Remove Column
          </button>
        </div>

        <NestedLinkListEditor
          title={`${group.heading || 'Column'} Links & Dropdowns`}
          links={group.links}
          onChange={(links) =>
            onChange(groups.map((g, i) => (i === gIdx ? { ...g, links } : g)))
          }
        />
      </div>
    ))}
  </div>
);

export const GlobalElementsPage: React.FC = () => {
  const { confirm } = useAdminDialog();
  const toast = useAdminToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: ShellSlot = isValidSlot(rawTab) ? rawTab : 'header';

  const [items, setItems] = useState<GlobalElementRecord[]>([]);
  const [elementTypes, setElementTypes] = useState<ElementTypeDefinition[]>([]);
  const [selected, setSelected] = useState<GlobalElementRecord | null>(null);
  const [editorMode, setEditorMode] = useState<'visual' | 'json'>('visual');
  const [jsonContent, setJsonContent] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);

  /* Branded Create Global Element Modal */
  const [createOpen, setCreateOpen] = useState(false);
  const [createSlot, setCreateSlot] = useState<ShellSlot>('header');
  const [createName, setCreateName] = useState('');
  const [createKind, setCreateKind] = useState<'standard' | 'custom_html'>('standard');
  const [createBlueprintKey, setCreateBlueprintKey] = useState('contact_band');

  const pickPreferredForSlot = (list: GlobalElementRecord[], slot: ShellSlot) => {
    const slotList = list.filter((item) => item.slot === slot);
    return slotList.find((item) => item.isDefaultForSlot) ?? slotList[0] ?? null;
  };

  const load = async (targetSlot: ShellSlot = activeTab, preferredId?: string) => {
    const [list, types] = await Promise.all([
      adminApiProvider.listGlobalElements(),
      adminApiProvider.listElementTypes(),
    ]);
    setItems(list);
    setElementTypes(types);

    const byId = preferredId ? list.find((i) => i.id === preferredId && i.slot === targetSlot) : null;
    const next = byId ?? pickPreferredForSlot(list, targetSlot);
    setSelected(next);
    setJsonContent(next ? JSON.stringify(next.content, null, 2) : '');
    setJsonError(null);
    setDirty(false);
  };

  useEffect(() => {
    void load(activeTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* When switching slot tabs (e.g. clicking Side Menu tab or Sidebar link), auto-select that slot's Site Default */
  useEffect(() => {
    if (items.length === 0) return;
    if (selected?.slot === activeTab) return;
    const preferred = pickPreferredForSlot(items, activeTab);
    setSelected(preferred);
    setJsonContent(preferred ? JSON.stringify(preferred.content, null, 2) : '');
    setJsonError(null);
    setDirty(false);
    setEditorMode('visual');
  }, [activeTab, items, selected?.slot]);

  const setActiveTab = (slot: ShellSlot) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', slot);
    setSearchParams(next, { replace: true });
    const preferred = pickPreferredForSlot(items, slot);
    setSelected(preferred);
    setJsonContent(preferred ? JSON.stringify(preferred.content, null, 2) : '');
    setJsonError(null);
    setDirty(false);
    setEditorMode('visual');
  };

  const selectItem = (item: GlobalElementRecord) => {
    setSelected(item);
    setJsonContent(JSON.stringify(item.content, null, 2));
    setJsonError(null);
    setDirty(false);
  };

  const updateSelectedContent = (nextContent: Record<string, unknown>) => {
    if (!selected) return;
    const updated: GlobalElementRecord = { ...selected, content: nextContent };
    setSelected(updated);
    setJsonContent(JSON.stringify(nextContent, null, 2));
    setJsonError(null);
    setDirty(true);
  };

  const updateSelectedSettings = (nextSettings: Record<string, unknown>) => {
    if (!selected) return;
    setSelected({ ...selected, settings: nextSettings });
    setDirty(true);
  };

  const handleModeSwitch = (mode: 'visual' | 'json') => {
    if (!selected) return;
    if (mode === 'json') {
      setJsonContent(JSON.stringify(selected.content, null, 2));
      setJsonError(null);
      setEditorMode('json');
      return;
    }
    try {
      const parsed = JSON.parse(jsonContent) as Record<string, unknown>;
      setSelected({ ...selected, content: parsed });
      setJsonError(null);
      setEditorMode('visual');
    } catch {
      setJsonError('Fix the JSON syntax error before switching back to Visual Editor.');
    }
  };

  const handleJsonChange = (raw: string) => {
    setJsonContent(raw);
    setDirty(true);
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      setJsonError(null);
      if (selected) {
        setSelected({ ...selected, content: parsed });
      }
    } catch {
      setJsonError('Invalid JSON syntax — live preview paused until valid.');
    }
  };

  const openCreateModal = (slot: ShellSlot) => {
    setCreateSlot(slot);
    setCreateName('');
    setCreateKind('standard');
    setCreateBlueprintKey(
      elementTypes.find((t) => t.componentKey !== 'custom_element')?.componentKey ?? 'contact_band'
    );
    setCreateOpen(true);
  };

  const handleConfirmCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName.trim()) return;
    const slot = createSlot;
    const now = new Date().toISOString();

    let record: GlobalElementRecord;
    if (createKind === 'custom_html') {
      const starter = getCustomHtmlStarterForSlot(slot);
      record = {
        id: `glob-${slot}-${Date.now().toString(36)}`,
        name: createName.trim(),
        slot,
        componentKey: 'custom_element',
        content: {
          brandName: 'Purse TIME',
          title: slot === 'section' ? createName.trim() : 'Purse TIME',
          htmlTemplate: starter.htmlTemplate,
          emptyHtml: '<p class="custom-empty">No matching bags found.</p>',
        },
        settings: {
          customCss: starter.customCss,
          ...(slot === 'section' ? { dataSourceMode: 'none' } : {}),
          ...(slot === 'menu' ? { layoutStyle: 'fullscreen', themePreset: 'navy' } : {}),
          ...(slot === 'modal' ? { size: 'md', themePreset: 'ivory', backdropStyle: 'blur' } : {}),
        },
        isDefaultForSlot: false,
        createdAt: now,
        updatedAt: now,
      };
    } else if (slot === 'modal') {
      record = {
        id: `glob-modal-${Date.now().toString(36)}`,
        name: createName.trim(),
        slot: 'modal',
        componentKey: 'site_modal',
        content: {
          title: createName.trim(),
          body: '<p>Share important details, a sizing note, or a quick inquiry form with visitors.</p>',
          closeButtonLabel: 'Close',
          embedForm: false,
          formFields: [
            { id: 'mf-1', name: 'name', label: 'Full name', type: 'text', placeholder: 'Your name', required: true, width: 'half' },
            { id: 'mf-2', name: 'email', label: 'Email address', type: 'email', placeholder: 'you@example.com', required: true, width: 'half' },
            { id: 'mf-3', name: 'message', label: 'Message', type: 'textarea', placeholder: 'How can we help?', required: true, width: 'full' },
          ],
          formSubmitLabel: 'Send message',
          formSuccessMessage: 'Thank you — we received your message and will reply by email.',
          primaryCta: {
            enabled: true,
            label: 'Browse all bags',
            href: '/gallery',
            action: 'navigate',
          },
        },
        settings: {
          size: 'md',
          themePreset: 'ivory',
          backdropStyle: 'blur',
        },
        isDefaultForSlot: false,
        createdAt: now,
        updatedAt: now,
      };
    } else if (slot === 'section') {
      const def = elementTypes.find((t) => t.componentKey === createBlueprintKey);
      record = {
        id: `glob-section-${Date.now().toString(36)}`,
        name: createName.trim(),
        slot: 'section',
        componentKey: def?.componentKey ?? 'contact_band',
        content: def
          ? JSON.parse(JSON.stringify(def.defaultConfig.content))
          : {
              title: 'Ask about a bag',
              body: 'Tell us which handbag you are interested in, and we will reply by email.',
              ctaLabel: 'Send an inquiry',
            },
        settings: def ? JSON.parse(JSON.stringify(def.defaultConfig.settings)) : {},
        isDefaultForSlot: false,
        createdAt: now,
        updatedAt: now,
      };
    } else {
      record = {
        id: `glob-${slot}-${Date.now().toString(36)}`,
        name: createName.trim(),
        slot,
        componentKey:
          slot === 'header' ? 'site_header' : slot === 'footer' ? 'site_footer' : 'site_menu',
        content:
          slot === 'header'
            ? {
                brandName: 'Purse TIME',
                logo: { mode: 'site_default' },
                topStart: [
                  {
                    label: 'All Bags',
                    href: '/gallery',
                    children: [
                      { label: 'View All Bags', href: '/gallery' },
                      { label: 'Hermès', href: '/gallery?maison=hermes' },
                      { label: 'Chanel', href: '/gallery?maison=chanel' },
                    ],
                  },
                ],
                topEnd: [{ label: 'Contact', href: '#inquiry', action: 'open_inquiry' }],
              }
            : slot === 'menu'
              ? {
                  brandName: 'Purse TIME',
                  logo: { mode: 'site_default', showBrandText: true },
                  closeButtonLabel: 'Close',
                  introText: 'Multi-brand handbag showroom.',
                  cta: {
                    enabled: true,
                    label: 'Send an inquiry',
                    href: '#inquiry',
                    action: 'open_inquiry',
                  },
                  primaryLinks: [
                    { label: 'Home', href: '/' },
                    {
                      label: 'All Bags',
                      href: '/gallery',
                      children: [
                        { label: 'View All Bags', href: '/gallery' },
                        { label: 'Hermès', href: '/gallery?maison=hermes' },
                        { label: 'Chanel', href: '/gallery?maison=chanel' },
                      ],
                    },
                    { label: 'About Us', href: '/about' },
                  ],
                  groups: [
                    {
                      heading: 'Brands',
                      links: [
                        { label: 'Hermès', href: '/gallery?maison=hermes' },
                        { label: 'Chanel', href: '/gallery?maison=chanel' },
                      ],
                    },
                  ],
                  footerLeft: 'Purse TIME',
                  footerRight: 'Direct email replies only',
                }
              : {
                  brandName: 'Purse TIME',
                  logo: { mode: 'site_default', showBrandText: true },
                  footerTagline: 'Multi-brand handbag showroom',
                  copyright: '© 2026 Purse TIME',
                  disclaimer: 'All brand names belong to their respective owners.',
                  footerGroups: [
                    {
                      heading: 'Links',
                      links: [{ label: 'Contact', href: '#inquiry', action: 'open_inquiry' }],
                    },
                  ],
                },
        settings:
          slot === 'header'
            ? { showMenuButton: true }
            : slot === 'menu'
              ? {
                  layoutStyle: 'drawer_right',
                  drawerWidth: 'md',
                  backdropStyle: 'blur',
                  menuAlignment: 'left',
                  primaryFontStyle: 'script',
                  themePreset: 'navy',
                  showSecondaryColumn: true,
                  showFooterBar: true,
                  expandNestedByDefault: false,
                }
              : {},
        isDefaultForSlot: false,
        createdAt: now,
        updatedAt: now,
      };
    }

    try {
      const saved = await adminApiProvider.saveGlobalElement(record);
      setCreateOpen(false);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set('tab', slot);
      setSearchParams(nextParams, { replace: true });
      await load(slot, saved.id);
      setEditorMode('visual');
      toast.success(`Created "${saved.name}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to create element.', 'Create failed');
    }
  };

  const handleSave = async () => {
    if (!selected) return;
    if (!selected.name.trim()) {
      toast.error('Please enter a Display Name before saving.', 'Missing name');
      return;
    }
    if (editorMode === 'json' && jsonError) {
      toast.error('Cannot save: please fix the invalid JSON syntax first.', 'Invalid JSON');
      return;
    }
    try {
      const contentToSave =
        editorMode === 'json'
          ? (JSON.parse(jsonContent) as Record<string, unknown>)
          : selected.content;
      const saved = await adminApiProvider.saveGlobalElement({
        ...selected,
        name: selected.name.trim(),
        content: contentToSave,
      });
      await load(saved.slot, saved.id);
      toast.success(`Saved "${saved.name}" — synced across all linked pages.`);
    } catch (err) {
      toast.error(
        err instanceof SyntaxError
          ? 'Invalid JSON format in element configuration.'
          : err instanceof Error
            ? err.message
            : 'Unable to save changes.',
        'Save failed'
      );
    }
  };

  const handleSetAsDefault = async (item: GlobalElementRecord) => {
    if (item.slot === 'section' || item.slot === 'modal' || item.isDefaultForSlot) return;
    try {
      await adminApiProvider.setDefaultGlobalElement(item.id, item.slot);
      await load(item.slot, item.id);
      toast.success(
        `"${item.name}" is now the Site Default ${item.slot === 'menu' ? 'Side Menu' : item.slot}.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to update default element.',
        'Update failed'
      );
    }
  };

  const handleDelete = async (item: GlobalElementRecord) => {
    if (item.isDefaultForSlot) return;
    const ok = await confirm({
      title: 'Delete Global Element',
      message: `Permanently delete "${item.name}"? Pages using it will fall back to the site default.`,
      confirmLabel: 'Delete Element',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await adminApiProvider.deleteGlobalElement(item.id);
      await load(activeTab);
      toast.success(`Deleted "${item.name}".`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete element.', 'Delete failed');
    }
  };

  const selectedSectionDef = useMemo(() => {
    if (!selected || selected.slot !== 'section') return null;
    return elementTypes.find((t) => t.componentKey === selected.componentKey) ?? null;
  }, [selected, elementTypes]);

  const handleChangeSectionType = (componentKey: string) => {
    if (!selected) return;
    const def = elementTypes.find((t) => t.componentKey === componentKey);
    if (!def) return;
    const nextContent = JSON.parse(JSON.stringify(def.defaultConfig.content)) as Record<
      string,
      unknown
    >;
    const nextSettings = JSON.parse(JSON.stringify(def.defaultConfig.settings)) as Record<
      string,
      unknown
    >;
    setSelected({
      ...selected,
      componentKey,
      content: nextContent,
      settings: nextSettings,
    });
    setJsonContent(JSON.stringify(nextContent, null, 2));
    setJsonError(null);
  };

  const activeTabMeta = SLOT_TABS.find((t) => t.slot === activeTab) ?? SLOT_TABS[0];
  const visibleItems = useMemo(
    () =>
      items
        .filter((i) => i.slot === activeTab)
        .sort((a, b) => Number(Boolean(b.isDefaultForSlot)) - Number(Boolean(a.isDefaultForSlot))),
    [items, activeTab]
  );

  /* Derive the active slot's selected record synchronously so switching Website sidebar tabs never flashes a stale slot */
  const activeSelected = useMemo(
    () => (selected && selected.slot === activeTab ? selected : visibleItems[0] ?? null),
    [selected, activeTab, visibleItems]
  );

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-5">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-heading">
            Global Elements
          </h1>
          <p className="mt-1 font-sans text-sm text-ink-2">{activeTabMeta.description}</p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal(activeTab)}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-[#122A55] px-4 text-xs font-medium text-white hover:bg-[#B53555]"
        >
          <Plus className="h-3.5 w-3.5" />
          {activeTabMeta.createLabel}
        </button>
      </div>

      {/* Dedicated Slot Editor Tabs (Headers | Side / Mobile Menu | Footers | Shared Sections) */}
      <div
        role="tablist"
        aria-label="Global element editors"
        className="mt-5 flex flex-wrap gap-1.5 border-b border-hairline pb-3"
      >
        {SLOT_TABS.map((tab) => {
          const Icon = tab.icon;
          const count = items.filter((i) => i.slot === tab.slot).length;
          const isActive = activeTab === tab.slot;
          return (
            <button
              key={tab.slot}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.slot)}
              className={`inline-flex h-10 cursor-pointer items-center gap-2 border px-4 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-[#122A55] bg-[#122A55] text-white'
                  : 'border-hairline bg-surface text-ink-2 hover:border-gold hover:text-heading'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 text-[10px] ${
                  isActive ? 'bg-white/15 text-white' : 'bg-subtle text-ink-3'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[290px_minmax(0,1fr)]">
        {/* Filtered Variant List for Active Slot */}
        <div className="grid content-start gap-2">
          <div className="flex items-center justify-between px-1 pb-1">
            <span className="text-[11px] font-semibold tracking-wider text-ink-3 uppercase">
              {activeTabMeta.label} Variants
            </span>
          </div>

          {visibleItems.map((item) => {
            const modalTriggerBadge =
              item.slot === 'modal'
                ? shortTriggerBadge(item.settings?.trigger as ModalTriggerRule | undefined)
                : null;
            return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectItem(item)}
              className={`flex cursor-pointer items-start justify-between border p-3.5 text-left transition-colors ${
                activeSelected?.id === item.id
                  ? 'border-[#B53555] bg-surface'
                  : 'border-hairline bg-surface hover:border-gold'
              }`}
            >
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1.5 text-sm font-medium text-heading">
                  {item.slot === 'section' ? (
                    <Layers className="h-3.5 w-3.5 shrink-0 text-gold-ink" />
                  ) : item.slot === 'menu' ? (
                    <PanelRight className="h-3.5 w-3.5 shrink-0 text-gold-ink" />
                  ) : item.slot === 'modal' ? (
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-gold-ink" />
                  ) : (
                    <Globe className="h-3.5 w-3.5 shrink-0 text-gold-ink" />
                  )}
                  <span className="truncate">{item.name}</span>
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {item.isDefaultForSlot ? (
                    <span className="inline-flex items-center gap-1 bg-[#B47C2E]/15 px-1.5 py-0.5 text-[10px] font-semibold text-gold-ink">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      Site Default
                    </span>
                  ) : (
                    <span className="text-[11px] text-ink-3">
                      {item.componentKey === 'custom_element' ? 'Custom HTML' : 'Custom Variant'}
                    </span>
                  )}
                  {modalTriggerBadge && (
                    <span className="bg-[#B53555]/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-accent-ink">
                      {modalTriggerBadge}
                    </span>
                  )}
                </div>
              </div>
              {!item.isDefaultForSlot && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDelete(item);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      void handleDelete(item);
                    }
                  }}
                  className="p-1 text-ink-3 hover:text-error"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </span>
              )}
            </button>
          );
          })}

          {visibleItems.length === 0 && (
            <div className="border border-dashed border-hairline bg-subtle p-5 text-center text-xs text-ink-3">
              No {activeTabMeta.label.toLowerCase()} yet. Click{' '}
              <strong>+ {activeTabMeta.createLabel}</strong> to create one.
            </div>
          )}
        </div>

        {/* Dedicated Slot Editor Workspace */}
        {activeSelected && selected?.id === activeSelected.id && (
          <div className="grid min-w-0 content-start gap-5 overflow-hidden border border-hairline bg-surface p-5 sm:p-6">
            {/* Top Bar: Title + Default Status + Visual/JSON Toggle + Save */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-heading">{selected.name}</h2>
                  {selected.isDefaultForSlot && (
                    <span className="inline-flex items-center gap-1 bg-[#B47C2E]/15 px-2 py-0.5 text-[10px] font-semibold text-gold-ink">
                      <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                      Site Default
                    </span>
                  )}
                  {dirty && (
                    <span className="border border-[#D97706]/40 bg-[#D97706]/12 px-2 py-0.5 text-[10px] font-medium text-[#B45309] dark:text-[#FBBF24]">
                      Unsaved edits
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-ink-3">
                  {selected.slot === 'header'
                    ? 'Site-wide Header — applies to all pages unless overridden in Page Builder'
                    : selected.slot === 'menu'
                      ? 'Site-wide Side / Mobile Menu — applies to all pages unless overridden in Page Builder'
                      : selected.slot === 'footer'
                        ? 'Site-wide Footer — applies to all pages unless overridden in Page Builder'
                        : selected.slot === 'modal'
                          ? 'Managed Popup Modal — trigger from any button, nav link, or custom HTML'
                          : 'Shared Block — edits update everywhere this block is linked'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selected.slot !== 'section' &&
                  selected.slot !== 'modal' &&
                  !selected.isDefaultForSlot && (
                  <button
                    type="button"
                    onClick={() => void handleSetAsDefault(selected)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold bg-surface px-3 text-xs font-medium text-heading hover:bg-[#B47C2E]/10"
                  >
                    <Star className="h-3.5 w-3.5 text-gold-ink" />
                    Set as Site Default
                  </button>
                )}

                <div className="inline-flex border border-control bg-bg p-0.5">
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('visual')}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium ${
                      editorMode === 'visual'
                        ? 'bg-[#122A55] text-white'
                        : 'text-ink-2 hover:text-heading'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Visual Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('json')}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1.5 px-2.5 text-xs font-medium ${
                      editorMode === 'json'
                        ? 'bg-[#122A55] text-white'
                        : 'text-ink-2 hover:text-heading'
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Advanced: JSON
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => void handleSave()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-[#B53555] px-4 text-xs font-medium text-white hover:bg-[#122A55]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Changes
                </button>
              </div>
            </div>

            {/* Live Preview */}
            <div className="grid gap-1.5">
              <span className="text-[11px] font-medium tracking-wider text-ink-3 uppercase">
                Live Interactive Preview
              </span>
              <GlobalElementLivePreview item={selected} />
            </div>

            {/* Display Name */}
            <div className="grid gap-1.5">
              <label className="text-xs font-medium text-heading">Display Name</label>
              <input
                value={selected.name}
                onChange={(e) => {
                  setSelected({ ...selected, name: e.target.value });
                  setDirty(true);
                }}
                className="h-9 border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
              />
            </div>

            {jsonError && (
              <div className="border border-error/40 bg-error/10 px-3 py-2 text-xs text-error">
                {jsonError}
              </div>
            )}

            {/* VISUAL EDITOR MODE */}
            {editorMode === 'visual' && (
              <div className="grid gap-5">
                {selected.slot === 'modal' && (
                  <ModalEditor
                    item={selected}
                    allModals={items.filter((g) => g.slot === 'modal')}
                    onChangeContent={updateSelectedContent}
                    onChangeSettings={updateSelectedSettings}
                  />
                )}

                {selected.slot !== 'section' &&
                  selected.slot !== 'modal' &&
                  selected.componentKey === 'custom_element' && (
                  <div className="grid gap-4">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">
                          Title / Brand (<code className="font-mono text-[11px]">{'{{sectionTitle}}'}</code>)
                        </label>
                        <input
                          value={
                            typeof selected.content.title === 'string'
                              ? selected.content.title
                              : typeof selected.content.brandName === 'string'
                                ? selected.content.brandName
                                : ''
                          }
                          onChange={(e) =>
                            updateSelectedContent({
                              ...selected.content,
                              title: e.target.value,
                              brandName: e.target.value,
                            })
                          }
                          placeholder="Purse TIME"
                          className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
                        />
                      </div>
                      {selected.slot === 'menu' && (
                        <div className="grid gap-1.5">
                          <label className="text-xs font-medium text-heading">Presentation</label>
                          <select
                            value={
                              typeof selected.settings.layoutStyle === 'string'
                                ? selected.settings.layoutStyle
                                : 'fullscreen'
                            }
                            onChange={(e) =>
                              updateSelectedSettings({
                                ...selected.settings,
                                layoutStyle: e.target.value,
                              })
                            }
                            className="h-9 border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                          >
                            <option value="fullscreen">Full-Screen Modal</option>
                            <option value="drawer_right">Right Side Drawer</option>
                            <option value="drawer_left">Left Side Drawer</option>
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="grid gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-heading">Custom HTML</label>
                        <div className="flex flex-wrap gap-1">
                          {[
                            { label: 'Brand Title', token: '{{sectionTitle}}' },
                            {
                              label: 'Contact Button',
                              token: '<button type="button" data-cms-inquire="general">Contact</button>',
                            },
                            ...(selected.slot === 'menu'
                              ? [
                                  {
                                    label: 'Close Menu Button',
                                    token: '<button type="button" data-cms-close-menu>Close</button>',
                                  },
                                ]
                              : []),
                          ].map((tok) => (
                            <button
                              key={tok.label}
                              type="button"
                              onClick={() => {
                                const cur =
                                  typeof selected.content.htmlTemplate === 'string'
                                    ? selected.content.htmlTemplate
                                    : '';
                                updateSelectedContent({
                                  ...selected.content,
                                  htmlTemplate: cur ? `${cur}\n${tok.token}` : tok.token,
                                });
                              }}
                              className="cursor-pointer border border-hairline bg-subtle px-2 py-0.5 font-mono text-[10px] text-ink-2 hover:border-gold hover:text-heading"
                            >
                              + {tok.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        rows={11}
                        spellCheck={false}
                        value={
                          typeof selected.content.htmlTemplate === 'string'
                            ? selected.content.htmlTemplate
                            : ''
                        }
                        onChange={(e) =>
                          updateSelectedContent({
                            ...selected.content,
                            htmlTemplate: e.target.value,
                          })
                        }
                        className="w-full resize-y border border-control bg-[#1A1918] p-3 font-mono text-xs leading-relaxed text-[#F2EDE4] focus:border-rose focus:outline-none"
                      />
                    </div>

                    <ElementThemeEditor
                      value={selected.settings.themeOverride as ElementThemeOverride | undefined}
                      onChange={(themeOverride) =>
                        updateSelectedSettings({ ...selected.settings, themeOverride })
                      }
                    />
                    <CustomCssEditor
                      componentKey="custom_element"
                      value={
                        typeof selected.settings.customCss === 'string'
                          ? selected.settings.customCss
                          : ''
                      }
                      onChange={(css) =>
                        updateSelectedSettings({ ...selected.settings, customCss: css })
                      }
                    />
                  </div>
                )}

                {selected.slot === 'header' && selected.componentKey !== 'custom_element' && (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">
                          Header Brand Name
                        </label>
                        <input
                          value={
                            typeof selected.content.brandName === 'string'
                              ? selected.content.brandName
                              : ''
                          }
                          onChange={(e) =>
                            updateSelectedContent({
                              ...selected.content,
                              brandName: e.target.value,
                            })
                          }
                          placeholder="Purse TIME"
                          className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
                        />
                      </div>

                      <label className="flex cursor-pointer items-center justify-between gap-3 self-end border border-hairline bg-subtle px-3 py-2 text-xs text-ink">
                        <span className="font-medium text-heading">
                          Show Mobile / Side Menu Button
                        </span>
                        <input
                          type="checkbox"
                          checked={selected.settings.showMenuButton !== false}
                          onChange={(e) =>
                            updateSelectedSettings({
                              ...selected.settings,
                              showMenuButton: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#B53555]"
                        />
                      </label>
                    </div>

                    <LogoConfigEditor
                      slot="header"
                      value={asLogo(selected.content.logo)}
                      onChange={(logo) => updateSelectedContent({ ...selected.content, logo })}
                    />

                    <NestedLinkListEditor
                      title="Left Navigation Links & Dropdown Groups"
                      links={asNavLinks(selected.content.topStart)}
                      onChange={(topStart) =>
                        updateSelectedContent({ ...selected.content, topStart })
                      }
                    />

                    <NestedLinkListEditor
                      title="Right Navigation Links & Dropdown Groups"
                      links={asNavLinks(selected.content.topEnd)}
                      onChange={(topEnd) => updateSelectedContent({ ...selected.content, topEnd })}
                    />

                    <div className="grid gap-4 border-t border-hairline pt-4">
                      <ElementThemeEditor
                        value={
                          selected.settings.themeOverride as ElementThemeOverride | undefined
                        }
                        onChange={(themeOverride) =>
                          updateSelectedSettings({ ...selected.settings, themeOverride })
                        }
                      />
                      <CustomCssEditor
                        componentKey="site_header"
                        value={
                          typeof selected.settings.customCss === 'string'
                            ? selected.settings.customCss
                            : ''
                        }
                        onChange={(css) =>
                          updateSelectedSettings({ ...selected.settings, customCss: css })
                        }
                      />
                    </div>
                  </>
                )}

                {selected.slot === 'menu' && selected.componentKey !== 'custom_element' && (
                  <SideMenuEditor
                    item={selected}
                    onChangeContent={updateSelectedContent}
                    onChangeSettings={updateSelectedSettings}
                  />
                )}

                {selected.slot === 'footer' && selected.componentKey !== 'custom_element' && (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">
                          Footer Brand Name
                        </label>
                        <input
                          value={
                            typeof selected.content.brandName === 'string'
                              ? selected.content.brandName
                              : ''
                          }
                          onChange={(e) =>
                            updateSelectedContent({
                              ...selected.content,
                              brandName: e.target.value,
                            })
                          }
                          placeholder="Purse TIME"
                          className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
                        />
                      </div>

                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">Footer Tagline</label>
                        <input
                          value={
                            typeof selected.content.footerTagline === 'string'
                              ? selected.content.footerTagline
                              : ''
                          }
                          onChange={(e) =>
                            updateSelectedContent({
                              ...selected.content,
                              footerTagline: e.target.value,
                            })
                          }
                          className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
                        />
                      </div>
                    </div>

                    <LogoConfigEditor
                      slot="footer"
                      value={asLogo(selected.content.logo)}
                      onChange={(logo) => updateSelectedContent({ ...selected.content, logo })}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">Copyright Line</label>
                        <input
                          value={
                            typeof selected.content.copyright === 'string'
                              ? selected.content.copyright
                              : ''
                          }
                          onChange={(e) =>
                            updateSelectedContent({
                              ...selected.content,
                              copyright: e.target.value,
                            })
                          }
                          className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
                        />
                      </div>

                      <div className="grid gap-1.5">
                        <label className="text-xs font-medium text-heading">Disclaimer Note</label>
                        <input
                          value={
                            typeof selected.content.disclaimer === 'string'
                              ? selected.content.disclaimer
                              : ''
                          }
                          onChange={(e) =>
                            updateSelectedContent({
                              ...selected.content,
                              disclaimer: e.target.value,
                            })
                          }
                          className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
                        />
                      </div>
                    </div>

                    <LinkGroupsEditor
                      title="Footer Link Columns"
                      groups={asLinkGroups(selected.content.footerGroups)}
                      onChange={(footerGroups) =>
                        updateSelectedContent({ ...selected.content, footerGroups })
                      }
                    />

                    <div className="grid gap-4 border-t border-hairline pt-4">
                      <ElementThemeEditor
                        value={
                          selected.settings.themeOverride as ElementThemeOverride | undefined
                        }
                        onChange={(themeOverride) =>
                          updateSelectedSettings({ ...selected.settings, themeOverride })
                        }
                      />
                      <CustomCssEditor
                        componentKey="site_footer"
                        value={
                          typeof selected.settings.customCss === 'string'
                            ? selected.settings.customCss
                            : ''
                        }
                        onChange={(css) =>
                          updateSelectedSettings({ ...selected.settings, customCss: css })
                        }
                      />
                    </div>
                  </>
                )}

                {selected.slot === 'section' && (
                  <>
                    <div className="grid gap-1.5">
                      <label className="text-xs font-medium text-heading">Section Component</label>
                      <select
                        value={selected.componentKey}
                        onChange={(e) => handleChangeSectionType(e.target.value)}
                        className="h-9 border border-control bg-bg px-3 text-xs text-ink focus:border-rose focus:outline-none"
                      >
                        {elementTypes.map((def) => (
                          <option key={def.componentKey} value={def.componentKey}>
                            {def.name} ({def.category})
                          </option>
                        ))}
                      </select>
                    </div>

                    {selected.componentKey === 'custom_element' ? (
                      <CustomElementInspector
                        content={selected.content}
                        settings={selected.settings}
                        onChangeContent={updateSelectedContent}
                        onChangeSettings={updateSelectedSettings}
                        includeCssEditor={false}
                      />
                    ) : selectedSectionDef ? (
                      <div className="grid gap-5">
                        <SchemaFieldRenderer
                          fields={selectedSectionDef.configurationSchema.content}
                          values={selected.content}
                          onChange={(key, value) =>
                            updateSelectedContent({ ...selected.content, [key]: value })
                          }
                        />
                        {selectedSectionDef.configurationSchema.settings.length > 0 && (
                          <div className="grid gap-3 border-t border-hairline pt-4">
                            <span className="text-xs font-semibold text-heading">
                              Display Settings
                            </span>
                            <SchemaFieldRenderer
                              fields={selectedSectionDef.configurationSchema.settings}
                              values={selected.settings}
                              onChange={(key, value) =>
                                updateSelectedSettings({ ...selected.settings, [key]: value })
                              }
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-ink-3">
                        No visual schema registered for &ldquo;{selected.componentKey}&rdquo;. Use
                        the JSON tab to edit raw fields.
                      </p>
                    )}

                    {SINGLE_PRODUCT_KEYS.has(selected.componentKey) && (
                      <SingleProductSourceEditor
                        title="Featured Handbag"
                        value={
                          selected.settings.singleProductSource as
                            | SingleProductDataSourceConfig
                            | undefined
                        }
                        legacyProductId={
                          typeof selected.settings.productId === 'string'
                            ? selected.settings.productId
                            : undefined
                        }
                        onChange={(nextSingle) =>
                          updateSelectedSettings({
                            ...selected.settings,
                            singleProductSource: nextSingle,
                            productId: nextSingle.productId,
                          })
                        }
                      />
                    )}

                    {DYNAMIC_PRODUCT_KEYS.has(selected.componentKey) && (
                      <ProductQueryBuilder
                        value={selected.settings.dataSource as ProductDataSourceConfig | undefined}
                        showPagination={selected.componentKey === 'catalog_gallery'}
                        defaultQueryVarsEnabled={selected.componentKey === 'catalog_gallery'}
                        onChange={(dataSource) =>
                          updateSelectedSettings({
                            ...selected.settings,
                            dataSource,
                            ...(selected.componentKey === 'catalog_gallery'
                              ? {
                                  enablePagination: dataSource.enablePagination,
                                  pageSize: dataSource.pageSize,
                                }
                              : {}),
                          })
                        }
                      />
                    )}

                    <div className="grid gap-4 border-t border-hairline pt-4">
                      {selected.componentKey !== 'custom_element' && (
                        <BlueprintHtmlEditor
                          componentKey={selected.componentKey}
                          content={selected.content}
                          settings={selected.settings}
                          onChangeSettings={updateSelectedSettings}
                        />
                      )}
                      <ElementThemeEditor
                        value={
                          selected.settings.themeOverride as ElementThemeOverride | undefined
                        }
                        onChange={(themeOverride) =>
                          updateSelectedSettings({ ...selected.settings, themeOverride })
                        }
                      />
                      <CustomCssEditor
                        componentKey={selected.componentKey}
                        value={
                          typeof selected.settings.customCss === 'string'
                            ? selected.settings.customCss
                            : ''
                        }
                        onChange={(css) =>
                          updateSelectedSettings({ ...selected.settings, customCss: css })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            {/* JSON MODE */}
            {editorMode === 'json' && (
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-heading">
                  Raw Element Configuration (JSON)
                </label>
                <textarea
                  rows={16}
                  spellCheck={false}
                  value={jsonContent}
                  onChange={(e) => handleJsonChange(e.target.value)}
                  className="w-full resize-y border border-control bg-[#1A1918] p-3 font-mono text-xs leading-relaxed text-[#F2EDE4] focus:border-rose focus:outline-none"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Create Global Element Modal (Standard Visual OR Full Custom HTML) */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create global element"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <form
            onSubmit={handleConfirmCreate}
            className="w-full max-w-lg border border-gold/50 bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-hairline bg-[#122A55] px-5 py-3.5 text-white">
              <h2 className="font-sans text-sm font-semibold">
                Create {activeTabMeta.createLabel.replace(/^New /, '')}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setCreateOpen(false)}
                className="inline-grid h-8 w-8 cursor-pointer place-items-center text-white/80 hover:bg-rose hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid gap-4 p-5">
              <div className="grid gap-1.5">
                <label htmlFor="create-global-name" className="text-xs font-medium text-heading">
                  Element Name *
                </label>
                <input
                  id="create-global-name"
                  required
                  autoFocus
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder={
                    createSlot === 'header'
                      ? 'e.g. Custom Promo Header'
                      : createSlot === 'menu'
                        ? 'e.g. Custom Side Drawer'
                        : createSlot === 'footer'
                          ? 'e.g. Minimal HTML Footer'
                          : createSlot === 'modal'
                            ? 'e.g. Sizing Guide or VIP Waitlist Popup'
                            : 'e.g. Custom Banner Block'
                  }
                  className="h-10 border border-control bg-bg px-3 text-sm text-ink focus:border-rose focus:outline-none"
                />
              </div>

              <div className="grid gap-2">
                <span className="text-xs font-medium text-heading">How do you want to build it?</span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={createKind === 'standard'}
                    onClick={() => setCreateKind('standard')}
                    className={`flex cursor-pointer flex-col items-start border p-3 text-left transition-colors ${
                      createKind === 'standard'
                        ? 'border-[#B53555] bg-[#122A55] text-white'
                        : 'border-hairline bg-bg text-heading hover:border-gold'
                    }`}
                  >
                    <span className="text-xs font-semibold">Standard Visual Builder</span>
                    <span
                      className={`mt-1 text-[11px] ${
                        createKind === 'standard' ? 'text-[#D4DCE8]' : 'text-ink-3'
                      }`}
                    >
                      Edit links, logos, text, and settings with forms.
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={createKind === 'custom_html'}
                    onClick={() => setCreateKind('custom_html')}
                    className={`flex cursor-pointer flex-col items-start border p-3 text-left transition-colors ${
                      createKind === 'custom_html'
                        ? 'border-[#B53555] bg-[#122A55] text-white'
                        : 'border-hairline bg-bg text-heading hover:border-gold'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                      <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Full Custom HTML &amp; CSS
                    </span>
                    <span
                      className={`mt-1 text-[11px] ${
                        createKind === 'custom_html' ? 'text-[#D4DCE8]' : 'text-ink-3'
                      }`}
                    >
                      Write your own HTML, CSS, and live product data.
                    </span>
                  </button>
                </div>
              </div>

              {createSlot === 'section' && createKind === 'standard' && (
                <div className="grid gap-1.5">
                  <label className="text-xs font-medium text-heading">Starting Layout</label>
                  <select
                    value={createBlueprintKey}
                    onChange={(e) => setCreateBlueprintKey(e.target.value)}
                    className="h-9 border border-control bg-bg px-2.5 text-xs text-ink focus:border-rose focus:outline-none"
                  >
                    {elementTypes
                      .filter((t) => t.componentKey !== 'custom_element')
                      .map((t) => (
                        <option key={t.componentKey} value={t.componentKey}>
                          {t.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-hairline bg-subtle px-5 py-3">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-9 cursor-pointer border border-control bg-surface px-4 text-xs font-medium text-ink hover:bg-raised"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-[#B53555] px-4 text-xs font-medium text-white hover:bg-[#122A55]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Create Element
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
