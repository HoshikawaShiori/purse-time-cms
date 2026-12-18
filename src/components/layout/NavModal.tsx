import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
import { BrandHeadingText } from '../common/BrandHeadingText';
import { CloseIcon } from '../common/Icons';
import { SmartLink } from '../common/SmartLink';

export const NavModal: React.FC = () => {
  const { navigation, siteSettings, navModalOpen, closeNavModal, openInquiry } = useShowroom();
  const location = useLocation();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (navModalOpen) {
      if (!dialog.open) {
        dialog.showModal();
        closeBtnRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [navModalOpen]);

  const handleClose = () => {
    closeNavModal();
    document.getElementById('menuToggle')?.focus();
  };

  const whiteLogo = siteSettings?.logos.white ?? '/assets/logo/purse-time-logo-white-512.png';
  const brandName = siteSettings?.brandName ?? 'Purse TIME';

  return (
    <dialog
      ref={dialogRef}
      id="navModal"
      aria-label="Full showroom navigation"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      className="nav-modal-anim fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto border-0 bg-night p-0 text-night-ink"
    >
      <div className="mx-auto flex min-h-full w-full max-w-[1304px] flex-col px-6 md:px-8">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-night-line bg-night py-4 md:py-5">
          <SmartLink
            href="/"
            aria-label={`${brandName} home`}
            onClick={closeNavModal}
            className="inline-flex items-center gap-4"
          >
            <img
              src={whiteLogo}
              alt={brandName}
              width={512}
              height={512}
              className="h-14 w-14 object-contain md:h-16 md:w-16"
            />
            <span className="font-script text-3xl leading-none font-normal text-night-ink md:text-4xl">
              <BrandHeadingText text={brandName} />
            </span>
          </SmartLink>
          <button
            ref={closeBtnRef}
            type="button"
            id="navModalClose"
            aria-label="Close navigation menu"
            onClick={handleClose}
            className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 border border-night-line px-4 text-sm font-medium text-night-ink transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white"
          >
            <span>Close</span>
            <CloseIcon />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 items-start gap-8 py-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-center md:gap-12 md:py-8 lg:gap-16 lg:py-12">
          <nav className="grid gap-1" aria-label="Primary pages">
            {(navigation?.modalPrimary ?? []).map((item) =>
              item.action === 'open_inquiry' ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openInquiry(null)}
                  className="inline-flex cursor-pointer items-baseline gap-4 py-1.5 text-left font-script text-[clamp(2.25rem,1.6rem+2.2vw,3.75rem)] leading-[1.08] font-normal text-night-ink transition-[color,transform] duration-150 ease-showroom hover:translate-x-1 hover:text-rose-soft"
                >
                  {item.label}
                </button>
              ) : (
                <SmartLink
                  key={item.label}
                  href={item.href}
                  aria-current={location.pathname === item.href ? 'page' : undefined}
                  onClick={closeNavModal}
                  className="inline-flex items-baseline gap-4 py-1.5 font-script text-[clamp(2.25rem,1.6rem+2.2vw,3.75rem)] leading-[1.08] font-normal text-night-ink transition-[color,transform] duration-150 ease-showroom hover:translate-x-1 hover:text-rose-soft aria-[current=page]:text-rose-soft"
                >
                  {item.label}
                </SmartLink>
              )
            )}
          </nav>

          <div className="grid gap-5 border-t border-night-line pt-6 md:gap-5 md:border-t-0 md:border-l md:pt-0 md:pl-10 lg:gap-6 lg:pl-12">
            {(navigation?.modalGroups ?? []).map((group) => (
              <div key={group.heading}>
                <h2 className="mb-2 font-serif text-sm font-medium text-gold-soft">
                  {group.heading}
                </h2>
                <ul className="grid gap-0.5" role="list">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <SmartLink
                        href={link.href}
                        onClick={closeNavModal}
                        className="inline-flex min-h-10 items-center text-[0.9375rem] font-normal text-night-ink-2 transition-colors duration-150 ease-showroom hover:text-white md:min-h-8"
                      >
                        {link.label}
                      </SmartLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-night-line py-4 text-xs text-night-ink-2">
          <p>{siteSettings?.modalFooterLeft ?? 'Purse TIME — Multi-brand handbag showroom'}</p>
          <p>{siteSettings?.modalFooterRight ?? 'Direct email inquiries only · No online checkout'}</p>
        </div>
      </div>
    </dialog>
  );
};
