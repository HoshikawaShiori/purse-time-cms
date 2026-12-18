import React from 'react';
import { Footer } from './Footer';
import { Header } from './Header';
import { InquiryModal } from './InquiryModal';
import { NavModal } from './NavModal';
import { ScrollProgressBar } from './ScrollProgressBar';

interface SiteLayoutProps {
  pageVariant: 'home' | 'inner';
  children: React.ReactNode;
}

export const SiteLayout: React.FC<SiteLayoutProps> = ({ pageVariant, children }) => (
  <div>
    <ScrollProgressBar />
    <a
      href="#main"
      className="fixed top-4 left-4 z-[2000] -translate-y-[160%] bg-navy px-4 py-3 text-sm font-medium text-[#FAF8F5] transition-transform duration-150 ease-showroom focus:translate-y-0"
    >
      Skip to content
    </a>
    <Header pageVariant={pageVariant} />
    <main id="main" className="min-h-svh">
      {children}
    </main>
    <Footer />
    <NavModal />
    <InquiryModal />
  </div>
);
