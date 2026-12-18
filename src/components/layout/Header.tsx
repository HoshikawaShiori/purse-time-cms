import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import { SmartLink } from '../common/SmartLink';

interface HeaderProps {
  pageVariant: 'home' | 'inner';
}

export const Header: React.FC<HeaderProps> = ({ pageVariant }) => {
  const { navigation, siteSettings, navModalOpen, openNavModal, openInquiry, activeSpyId } =
    useShowroom();
  const location = useLocation();
  const [isFloating, setIsFloating] = useState(false);

  useEffect(() => {
    const threshold = pageVariant === 'inner' ? 36 : 48;
    const onScroll = () => setIsFloating(window.scrollY > threshold);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [pageVariant]);

  const isCurrentLink = (href: string, spyTarget?: string): 'page' | 'location' | undefined => {
    if (spyTarget && location.pathname === '/' && activeSpyId === spyTarget) {
      return 'location';
    }
    if (href === location.pathname) {
      return 'page';
    }
    if (href === '/gallery' && location.pathname.startsWith('/gallery')) {
      return 'page';
    }
    return undefined;
  };

  const logos = siteSettings?.logos ?? {
    black: '/assets/logo/purse-time-logo-black-512.png',
    white: '/assets/logo/purse-time-logo-white-512.png',
    color: '/assets/logo/purse-time-logo-color-512.png',
  };
  const brandName = siteSettings?.brandName ?? 'Purse TIME';

  const headerColorClass =
    pageVariant === 'inner' ? 'text-ink' : 'text-hero-ink';

  const linkClass =
    'relative inline-flex min-h-11 items-center text-[0.9375rem] font-normal tracking-[0.01em] after:absolute after:inset-x-0 after:bottom-2 after:h-[1.5px] after:origin-left after:scale-x-0 after:bg-rose after:transition-transform after:duration-200 after:ease-showroom hover:after:scale-x-100 aria-[current=location]:after:scale-x-100 aria-[current=page]:after:scale-x-100';

  return (
    <header
      id="siteHeader"
      className={`fixed inset-x-0 top-0 z-100 px-6 pt-2 md:px-8 md:pt-4 ${headerColorClass}`}
    >
      {/* ONLY rounded element on the entire site: rounded-[20px] */}
      <nav
        aria-label="Main"
        className={`mx-auto grid max-w-[1240px] grid-cols-[44px_1fr_44px] items-center rounded-[20px] border transition-[background-color,border-color,box-shadow,transform,color] duration-150 ease-showroom md:grid-cols-[1fr_auto_1fr] ${
          isFloating
            ? 'h-16 -translate-y-1 border-gold/35 bg-[#FAF8F5]/95 px-4 text-navy shadow-[0_8px_24px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] backdrop-blur-md md:h-20 md:px-8'
            : 'h-[72px] border-transparent px-0 md:h-24'
        }`}
      >
        <div className="hidden items-center gap-8 md:flex">
          {(navigation?.topStart ?? []).map((item) => (
            <SmartLink
              key={item.label}
              href={item.href}
              className={linkClass}
              aria-current={isCurrentLink(item.href, item.spyTarget)}
            >
              {item.label}
            </SmartLink>
          ))}
        </div>

        <SmartLink
          href={pageVariant === 'home' ? '#top' : '/'}
          aria-label={`${brandName}, back to showroom`}
          className={`relative col-start-2 grid h-14 w-14 place-items-center justify-self-center transition-transform duration-200 ease-showroom md:col-start-auto md:h-[88px] md:w-[88px] ${
            isFloating ? 'scale-[0.82] md:scale-[0.78]' : 'scale-100'
          }`}
        >
          <img
            src={logos.black}
            alt={brandName}
            width={512}
            height={512}
            className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-showroom ${
              isFloating ? 'opacity-0' : 'logo-unscrolled-light'
            }`}
          />
          <img
            src={logos.white}
            alt=""
            aria-hidden="true"
            width={512}
            height={512}
            className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-showroom ${
              isFloating ? 'opacity-0' : 'logo-unscrolled-dark'
            }`}
          />
          <img
            src={logos.color}
            alt=""
            aria-hidden="true"
            width={512}
            height={512}
            className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-showroom ${
              isFloating ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </SmartLink>

        <div className="col-start-3 flex items-center justify-end justify-self-end gap-0 md:col-start-auto md:justify-self-auto md:gap-8">
          <div className="hidden items-center gap-8 md:flex">
            {(navigation?.topEnd ?? []).map((item) =>
              item.action === 'open_inquiry' ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openInquiry(null)}
                  className={`${linkClass} cursor-pointer`}
                >
                  {item.label}
                </button>
              ) : (
                <SmartLink
                  key={item.label}
                  href={item.href}
                  className={linkClass}
                  aria-current={isCurrentLink(item.href, item.spyTarget)}
                >
                  {item.label}
                </SmartLink>
              )
            )}
          </div>

          <button
            id="menuToggle"
            type="button"
            aria-expanded={navModalOpen}
            aria-controls="navModal"
            aria-label="Open full navigation menu"
            onClick={openNavModal}
            className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 text-current transition-colors duration-150 ease-showroom hover:text-rose md:px-2"
          >
            <span className="grid gap-1.5" aria-hidden="true">
              <span className="block h-[1.5px] w-5 bg-current" />
              <span className="block h-[1.5px] w-5 bg-current" />
            </span>
            <span className="hidden text-sm font-medium tracking-[0.01em] md:inline">
              Menu
            </span>
          </button>
        </div>
      </nav>
    </header>
  );
};
