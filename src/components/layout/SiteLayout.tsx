import React from 'react';
import { Footer } from './Footer';
import { Header } from './Header';
import { InquiryModal } from './InquiryModal';
import { NavModal } from './NavModal';

interface SiteLayoutProps {
  pageVariant: 'home' | 'inner';
  children: React.ReactNode;
}

export const SiteLayout: React.FC<SiteLayoutProps> = ({ pageVariant, children }) => (
  <div>
    <a
      href="#main"
      className="fixed top-3 left-3 z-[2000] -translate-y-[160%] bg-navy px-4 py-2.5 font-bold text-[#FAF8F5] transition-transform duration-150 ease-showroom focus:translate-y-0"
    >
      Skip to content
    </a>
    <Header pageVariant={pageVariant} />
    <main id="main">{children}</main>
    <Footer />
    <NavModal />
    <InquiryModal />
  </div>
);
