import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useShowroom } from '../../context/ShowroomContext';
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
      <div className="mx-auto flex min-h-full w-full max-w-[1304px] flex-col px-5 md:px-8">
        <div className="flex items-center justify-between border-b border-night-line py-5">
          <SmartLink
            href="/"
            aria-label={`${brandName} home`}
            onClick={closeNavModal}
            className="inline-flex items-center gap-3.5"
          >
            <img src={whiteLogo} alt={brandName} width={512} height={512} className="h-14 w-14 object-contain" />
          </SmartLink>
          <button
            ref={closeBtnRef}
            type="button"
            id="navModalClose"
            aria-label="Close navigation menu"
            onClick={handleClose}
            className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 border border-night-line px-3 text-[0.8125rem] font-bold text-night-ink transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white"
          >
            <span>Close</span>
            <CloseIcon />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 items-start gap-10 py-8 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-center md:gap-16 md:py-14">
          <nav className="grid gap-2" aria-label="Primary pages">
            {(navigation?.modalPrimary ?? []).map((item) =>
              item.action === 'open_inquiry' ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => openInquiry(null)}
                  className="inline-flex cursor-pointer items-baseline gap-4 py-2 text-left font-script text-[clamp(2.5rem,1.8rem+2.4vw,4rem)] font-semibold leading-[1.1] text-night-ink transition-all duration-150 ease-showroom hover:translate-x-1.5 hover:text-rose-soft"
                >
                  {item.label}
                </button>
              ) : (
                <SmartLink
                  key={item.label}
                  href={item.href}
                  aria-current={location.pathname === item.href ? 'page' : undefined}
                  onClick={closeNavModal}
                  className="inline-flex items-baseline gap-4 py-2 font-script text-[clamp(2.5rem,1.8rem+2.4vw,4rem)] font-semibold leading-[1.1] text-night-ink transition-all duration-150 ease-showroom hover:translate-x-1.5 hover:text-rose-soft aria-[current=page]:text-rose-soft"
                >
                  {item.label}
                </SmartLink>
              )
            )}
          </nav>

          <div className="grid gap-7 border-t border-night-line pt-8 md:gap-9 md:border-t-0 md:border-l md:pt-0 md:pl-12">
            {(navigation?.modalGroups ?? []).map((group) => (
              <div key={group.heading}>
                <h2 className="mb-3 font-serif text-sm font-bold text-gold-soft">{group.heading}</h2>
                <ul className="grid gap-0.5" role="list">
                  {group.links.map((link) => (
                    <li key={link.label}>
                      <SmartLink
                        href={link.href}
                        onClick={closeNavModal}
                        className="inline-flex min-h-10 items-center text-[0.9375rem] text-night-ink-2 transition-all duration-150 ease-showroom hover:translate-x-1 hover:text-white"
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

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-night-line pt-5 pb-7 text-[0.8125rem] text-night-ink-2">
          <p>{siteSettings?.modalFooterLeft ?? 'Purse TIME — Multi-brand handbag showroom'}</p>
          <p>{siteSettings?.modalFooterRight ?? 'Direct email inquiries only · No online checkout'}</p>
        </div>
      </div>
    </dialog>
  );
};
