import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { navigationService } from '../services/navigation/navigationService';
import { siteSettingsService } from '../services/siteSettings/siteSettingsService';
import type { MaisonKey, ProductRecord } from '../types/catalog';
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
  /* Cross-section home maison filter */
  homeMaisonFilter: MaisonKey | 'all';
  setHomeMaisonFilter: (key: MaisonKey | 'all') => void;
  /* Scrollspy active anchor */
  activeSpyId: string | null;
  setActiveSpyId: (id: string | null) => void;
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

  const [navModalOpen, setNavModalOpen] = useState(false);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [inquiryPiece, setInquiryPiece] = useState<ProductRecord | null>(null);
  const [homeMaisonFilter, setHomeMaisonFilter] = useState<MaisonKey | 'all'>('all');
  const [activeSpyId, setActiveSpyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadShell = async () => {
      const [nav, settings] = await Promise.all([
        navigation ? Promise.resolve(navigation) : navigationService.getNavigation(),
        siteSettings ? Promise.resolve(siteSettings) : siteSettingsService.getSiteSettings(),
      ]);
      if (!active) return;
      setNavigation(nav);
      setSiteSettings(settings);
    };
    void loadShell();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('is-locked', navModalOpen || inquiryOpen);
    return () => {
      document.documentElement.classList.remove('is-locked');
    };
  }, [navModalOpen, inquiryOpen]);

  const openNavModal = useCallback(() => setNavModalOpen(true), []);
  const closeNavModal = useCallback(() => setNavModalOpen(false), []);

  const openInquiry = useCallback((piece?: ProductRecord | null) => {
    setNavModalOpen(false);
    setInquiryPiece(piece ?? null);
    setInquiryOpen(true);
  }, []);

  const closeInquiry = useCallback(() => {
    setInquiryOpen(false);
  }, []);

  return (
    <ShowroomContext.Provider
      value={{
        navigation,
        siteSettings,
        ssrProducts: initialData?.ssrProducts,
        navModalOpen,
        openNavModal,
        closeNavModal,
        inquiryOpen,
        inquiryPiece,
        openInquiry,
        closeInquiry,
        homeMaisonFilter,
        setHomeMaisonFilter,
        activeSpyId,
        setActiveSpyId,
      }}
    >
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
