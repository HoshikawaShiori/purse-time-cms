import React from 'react';
import { useShowroom } from '../../context/ShowroomContext';
import { ScopedElementFrame } from '../common/ScopedElementFrame';
import { CustomModalHost } from './CustomModalHost';
import { Footer } from './Footer';
import { Header } from './Header';
import { InquiryModal } from './InquiryModal';
import { ModalTriggerEngine } from './ModalTriggerEngine';
import { NavModal } from './NavModal';
import { ScrollProgressBar } from './ScrollProgressBar';

interface SiteLayoutProps {
  pageVariant: 'home' | 'inner';
  children: React.ReactNode;
}

export const SiteLayout: React.FC<SiteLayoutProps> = ({ pageVariant, children }) => {
  const { headerOverride, footerOverride, menuOverride } = useShowroom();
  return (
    <div>
      <ScrollProgressBar />
      <a
        href="#main"
        className="fixed top-4 left-4 z-[2000] -translate-y-[160%] bg-navy px-4 py-3 text-sm font-medium text-[#FAF8F5] transition-transform duration-150 ease-showroom focus:translate-y-0"
      >
        Skip to content
      </a>
      <ScopedElementFrame
        instanceId="site-header"
        customCss={headerOverride?.customCss}
        themeOverride={headerOverride?.themeOverride}
      >
        <Header pageVariant={pageVariant} />
      </ScopedElementFrame>
      <main id="main" className="min-h-svh">
        {children}
      </main>
      <ScopedElementFrame
        instanceId="site-footer"
        customCss={footerOverride?.customCss}
        themeOverride={footerOverride?.themeOverride}
      >
        <Footer />
      </ScopedElementFrame>
      <ScopedElementFrame
        instanceId="site-menu"
        customCss={menuOverride?.customCss}
        themeOverride={menuOverride?.themeOverride}
      >
        <NavModal />
      </ScopedElementFrame>
      <InquiryModal />
      <CustomModalHost />
      <ModalTriggerEngine />
    </div>
  );
};
