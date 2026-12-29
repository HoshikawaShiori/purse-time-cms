import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { SiteThemeInjector } from '../components/common/SiteThemeInjector';
import { fetchGlobalElements } from '../providers/apiProvider';
import { configureTracker, trackBeginInquiry } from '../services/analytics/tracker';
import { navigationService } from '../services/navigation/navigationService';
import { siteSettingsService } from '../services/siteSettings/siteSettingsService';
import type {
  EffectiveFooterConfig,
  EffectiveHeaderConfig,
  EffectiveMenuConfig,
} from '../shared/resolvePageShell';
import type { MaisonKey, ProductRecord } from '../types/catalog';
import type { GlobalElementRecord, PageRecord } from '../types/cms';
import type { NavigationConfig, SiteSettings } from '../types/site';

export interface ShowroomInitialData {
  navigation?: NavigationConfig;
  siteSettings?: SiteSettings;
  /** Optional SSR hydration seed for product-displaying elements on first render only. */
  ssrProducts?: ProductRecord[];
}

interface ShowroomContextValue {
  navigation: NavigationConfig | null;
  siteSettings: SiteSettings | null;
  globalElements: GlobalElementRecord[];
  ssrProducts?: ProductRecord[];
  /* Full-screen nav modal */
  navModalOpen: boolean;
  openNavModal: () => void;
  closeNavModal: () => void;
  /* Contextual inquiry modal */
  inquiryOpen: boolean;
  inquiryPiece: ProductRecord | null;
  openInquiry: (piece?: ProductRecord | null) => void;
  closeInquiry: () => void;
  /* Managed CMS custom modals */
  activeModalId: string | null;
  openModal: (modalId: string) => void;
  closeModal: () => void;
  /* Cross-section home maison filter */
  homeMaisonFilter: MaisonKey | 'all';
  setHomeMaisonFilter: (key: MaisonKey | 'all') => void;
  /* Scrollspy active anchor */
  activeSpyId: string | null;
  setActiveSpyId: (id: string | null) => void;
  /* Active CMS page shell variant & per-page header/footer overrides */
  pageVariant: 'home' | 'inner' | null;
  setPageVariant: (variant: 'home' | 'inner' | null) => void;
  headerOverride: EffectiveHeaderConfig | null;
  setHeaderOverride: (cfg: EffectiveHeaderConfig | null) => void;
  footerOverride: EffectiveFooterConfig | null;
  setFooterOverride: (cfg: EffectiveFooterConfig | null) => void;
  menuOverride: EffectiveMenuConfig | null;
  setMenuOverride: (cfg: EffectiveMenuConfig | null) => void;
  activePageRecord: PageRecord | null;
  setActivePageRecord: (page: PageRecord | null) => void;
}

const ShowroomContext = createContext<ShowroomContextValue | null>(null);

export const ShowroomProvider: React.FC<{
  initialData?: ShowroomInitialData;
  children: React.ReactNode;
}> = ({ initialData, children }) => {
  const [navigation, setNavigation] = useState<NavigationConfig | null>(
    initialData?.navigation ?? null
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(
    initialData?.siteSettings ?? null
  );

  const [globalElements, setGlobalElements] = useState<GlobalElementRecord[]>([]);
  const [navModalOpen, setNavModalOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryPiece, setInquiryPiece] = useState<ProductRecord | null>(null);
  const [activeModalId, setActiveModalId] = useState<string | null>(null);
  const [homeMaisonFilter, setHomeMaisonFilter] = useState<MaisonKey | 'all'>('all');
  const [activeSpyId, setActiveSpyId] = useState<string | null>(null);
  const [pageVariant, setPageVariant] = useState<'home' | 'inner' | null>(null);
  const [headerOverride, setHeaderOverride] = useState<EffectiveHeaderConfig | null>(null);
  const [footerOverride, setFooterOverride] = useState<EffectiveFooterConfig | null>(null);
  const [menuOverride, setMenuOverride] = useState<EffectiveMenuConfig | null>(null);
  const [activePageRecord, setActivePageRecord] = useState<PageRecord | null>(null);

  useEffect(() => {
    let active = true;
    const loadShell = async () => {
      const [nav, settings, globals] = await Promise.all([
        navigation ? Promise.resolve(navigation) : navigationService.getNavigation(),
        siteSettings ? Promise.resolve(siteSettings) : siteSettingsService.getSiteSettings(),
        fetchGlobalElements(),
      ]);
      if (!active) return;
      setNavigation(nav);
      setSiteSettings(settings);
      setGlobalElements(globals);
    };
    void loadShell();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    configureTracker(siteSettings?.tracking);
  }, [siteSettings?.tracking]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onSettingsUpdated = () => {
      void siteSettingsService.getSiteSettings().then((s) => setSiteSettings(s));
      void fetchGlobalElements().then((g) => setGlobalElements(g));
    };
    window.addEventListener('pt:site-settings-updated', onSettingsUpdated);
    return () => window.removeEventListener('pt:site-settings-updated', onSettingsUpdated);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle(
      'is-locked',
      navModalOpen || inquiryOpen || Boolean(activeModalId)
    );
    return () => {
      document.documentElement.classList.remove('is-locked');
    };
  }, [navModalOpen, inquiryOpen, activeModalId]);

  const openNavModal = useCallback(() => {
    setActiveModalId(null);
    setNavModalOpen(true);
  }, []);
  const closeNavModal = useCallback(() => setNavModalOpen(false), []);

  const openInquiry = useCallback((piece?: ProductRecord | null) => {
    setNavModalOpen(false);
    setActiveModalId(null);
    setInquiryPiece(piece ?? null);
    setInquiryOpen(true);
    trackBeginInquiry(piece ?? null);
  }, []);

  const closeInquiry = useCallback(() => {
    setInquiryOpen(false);
  }, []);

  const openModal = useCallback((modalId: string) => {
    const clean = (modalId ?? '').trim();
    if (!clean) return;
    setNavModalOpen(false);
    if (clean === 'inquiry' || clean === 'built-in-inquiry') {
      setActiveModalId(null);
      setInquiryPiece(null);
      setInquiryOpen(true);
      return;
    }
    setInquiryOpen(false);
    setActiveModalId(clean);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModalId(null);
  }, []);

  return (
    <ShowroomContext.Provider
      value={{
        navigation,
        siteSettings,
        globalElements,
        ssrProducts: initialData?.ssrProducts,
        navModalOpen,
        openNavModal,
        closeNavModal,
        inquiryOpen,
        inquiryPiece,
        openInquiry,
        closeInquiry,
        activeModalId,
        openModal,
        closeModal,
        homeMaisonFilter,
        setHomeMaisonFilter,
        activeSpyId,
        setActiveSpyId,
        pageVariant,
        setPageVariant,
        headerOverride,
        setHeaderOverride,
        footerOverride,
        setFooterOverride,
        menuOverride,
        setMenuOverride,
        activePageRecord,
        setActivePageRecord,
      }}
    >
      <SiteThemeInjector settings={siteSettings} />
      {children}
    </ShowroomContext.Provider>
  );
};

export function useShowroom(): ShowroomContextValue {
  const ctx = useContext(ShowroomContext);
  if (!ctx) {
    throw new Error('useShowroom must be used inside <ShowroomProvider>.');
  }
  return ctx;
}
