import React, { useEffect, useRef, useState } from 'react';
import { useShowroom } from '../../context/ShowroomContext';
import { trackLeadGenerated } from '../../services/analytics/tracker';
import { catalogService } from '../../services/catalog/catalogService';
import { BrandHeadingText } from '../common/BrandHeadingText';
import { CloseIcon } from '../common/Icons';

const BLANK_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Branded full-screen Contact & Piece Inquiry modal.
 * Opens directly from global Contact links (Header, Footer, NavModal) or from any handbag card/dossier.
 */
export const InquiryModal: React.FC = () => {
  const { inquiryOpen, inquiryPiece, closeInquiry, siteSettings } = useShowroom();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const doneTitleRef = useRef<HTMLHeadingElement | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [nameError, setNameError] = useState(false);
  const [emailError, setEmailError] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (inquiryOpen) {
      setName('');
      setEmail('');
      setMessage('');
      setNameError(false);
      setEmailError(false);
      setSubmitError(null);
      setSubmitting(false);
      setDoneMessage(null);

      if (!dialog.open) {
        dialog.showModal();
        nameRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [inquiryOpen, inquiryPiece]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const nameOk = name.trim() !== '';
    const emailOk = EMAIL_RE.test(email.trim());
    setNameError(!nameOk);
    setEmailError(!emailOk);
    setSubmitError(null);

    if (!nameOk || !emailOk) {
      (!nameOk ? nameRef.current : emailRef.current)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await catalogService.submitInquiry({
        pieceId: inquiryPiece?.id,
        pieceSlug: inquiryPiece?.slug,
        pieceName: inquiryPiece?.fullName,
        name: name.trim(),
        email: email.trim(),
        message: message.trim() || undefined,
      });

      trackLeadGenerated({
        referenceId: result.referenceId,
        product: inquiryPiece,
        leadSource: 'inquiry_modal',
      });

      const first = name.trim().split(/\s+/)[0];
      const text = inquiryPiece
        ? `Thank you, ${first}. Your inquiry about the ${inquiryPiece.fullName} has been sent. We will reply to ${email.trim()}.`
        : `Thank you, ${first}. Your inquiry has been sent. We will reply to ${email.trim()}.`;
      setDoneMessage(text);
      requestAnimationFrame(() => doneTitleRef.current?.focus());
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to send your inquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whiteLogo = siteSettings?.logos.white ?? '/assets/logo/purse-time-logo-white-512.png';
  const brandName = siteSettings?.brandName ?? 'Purse TIME';
  const inputClass =
    'min-h-12 w-full border border-control bg-surface px-4 py-3 text-ink transition-colors duration-150 ease-showroom hover:border-gold focus-visible:border-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose aria-[invalid=true]:border-error';

  return (
    <dialog
      ref={dialogRef}
      id="inquiry"
      aria-labelledby="inquiryTitle"
      onCancel={(e) => {
        e.preventDefault();
        closeInquiry();
      }}
      className="nav-modal-anim fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto border-0 bg-bg p-0 text-ink"
    >
      <div className="flex min-h-full flex-col">
        {/* Branded sticky header bar */}
        <div className="sticky top-0 z-20 border-b border-night-line bg-night text-night-ink">
          <div className="mx-auto flex w-full max-w-[1304px] items-center justify-between px-6 py-4 md:px-8">
            <div className="inline-flex items-center gap-4">
              <img
                src={whiteLogo}
                alt={brandName}
                width={512}
                height={512}
                className="h-14 w-14 object-contain md:h-16 md:w-16"
              />
              <div className="flex flex-col">
                <span className="font-script text-3xl leading-none font-normal text-night-ink">
                  <BrandHeadingText text={brandName} />
                </span>
                <span className="mt-1 hidden text-xs font-normal text-gold-soft sm:inline">
                  {inquiryPiece ? 'Bag inquiry' : 'Contact us'}
                </span>
              </div>
            </div>
            <button
              type="button"
              id="inquiryClose"
              aria-label="Close contact modal"
              onClick={closeInquiry}
              className="inline-flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 border border-night-line px-4 text-sm font-medium text-night-ink transition-colors duration-150 ease-showroom hover:border-rose hover:bg-rose hover:text-white"
            >
              <span>Close</span>
              <CloseIcon />
            </button>
          </div>
        </div>

        {/* Full-screen two-column editorial split */}
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Left branded midnight-navy column */}
          <aside className="flex flex-col justify-between border-b border-night-line bg-night px-6 py-10 text-night-ink md:px-10 md:py-12 lg:border-r lg:border-b-0 lg:px-12 lg:py-16">
            {inquiryPiece ? (
              <div id="inquiryPiece" className="mx-auto w-full max-w-[380px] lg:mx-0">
                <p className="mb-4 text-xs font-medium text-gold-soft">Selected bag</p>
                <div className="grid grid-cols-[96px_1fr] items-center gap-4 lg:grid-cols-1 lg:gap-5">
                  <div className="aspect-[4/5] overflow-hidden border border-night-line bg-charcoal">
                    <img
                      id="inquiryImage"
                      src={inquiryPiece.image ?? BLANK_IMG}
                      alt={inquiryPiece.fullName}
                      width={600}
                      height={750}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p id="inquiryPieceName" className="font-serif text-xl leading-snug font-medium text-night-ink">
                      {inquiryPiece.fullName}
                    </p>
                    <p id="inquiryPieceMeta" className="mt-1.5 text-sm text-night-ink-2">
                      {inquiryPiece.origin} · {inquiryPiece.spec}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center lg:mx-0">
                <img
                  src={whiteLogo}
                  alt=""
                  aria-hidden="true"
                  width={512}
                  height={512}
                  className="mb-6 h-24 w-24 object-contain opacity-95 md:h-28 md:w-28"
                />
                <p className="mb-3 text-xs font-medium text-gold-soft">Direct email contact</p>
                <h2 className="pl-1 font-script text-[clamp(3rem,2.2rem+2.6vw,4.75rem)] leading-[1.06] font-normal text-night-ink text-balance md:pl-0">
                  <BrandHeadingText text={brandName} />
                </h2>
                <p className="mt-5 max-w-[38ch] text-base leading-[1.7] text-night-ink-2">
                  Tell us which handbag caught your eye, or what brand, style, or color you are
                  looking for. We reply directly by email.
                </p>
              </div>
            )}

            <div className="mt-8 border-t border-night-line pt-5 text-xs text-night-ink-2 lg:mt-12">
              <p>{siteSettings?.modalFooterRight ?? 'Direct email replies only · No online checkout'}</p>
            </div>
          </aside>

          {/* Right inquiry form column */}
          <div className="flex items-center justify-center bg-bg px-6 py-10 md:px-10 md:py-14 lg:px-16">
            <div className="w-full max-w-[520px]">
              {!doneMessage ? (
                <div id="inquiryFormView">
                  <h2
                    id="inquiryTitle"
                    className="pl-1 font-script text-[clamp(2.75rem,2rem+2vw,4rem)] leading-[1.08] font-normal text-heading text-balance md:pl-0"
                  >
                    {inquiryPiece ? `Ask about the ${inquiryPiece.fullName}` : 'Send an inquiry'}
                  </h2>
                  <p id="inquiryLead" className="mt-3 text-base text-ink-2">
                    {inquiryPiece
                      ? 'This bag is attached to your message. We reply by email.'
                      : 'Leave your details and a short note. We will reply directly by email.'}
                  </p>

                  <form id="inquiryForm" noValidate onSubmit={handleSubmit} className="mt-8 grid gap-5">
                    <div className="grid gap-2">
                      <label htmlFor="fieldName" className="text-sm font-medium text-heading">
                        Name
                      </label>
                      <input
                        ref={nameRef}
                        id="fieldName"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        placeholder="Your full name"
                        value={name}
                        aria-invalid={nameError || undefined}
                        aria-describedby="errorName"
                        onChange={(e) => {
                          setName(e.target.value);
                          if (nameError && e.target.value.trim() !== '') setNameError(false);
                        }}
                        className={inputClass}
                      />
                      <p id="errorName" hidden={!nameError} className="text-sm text-error">
                        Enter your name so we know who to reply to.
                      </p>
                    </div>

                    <div className="grid gap-2">
                      <label htmlFor="fieldEmail" className="text-sm font-medium text-heading">
                        Email
                      </label>
                      <input
                        ref={emailRef}
                        id="fieldEmail"
                        name="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        placeholder="you@example.com"
                        value={email}
                        aria-invalid={emailError || undefined}
                        aria-describedby="errorEmail"
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (emailError && EMAIL_RE.test(e.target.value.trim())) setEmailError(false);
                        }}
                        className={inputClass}
                      />
                      <p id="errorEmail" hidden={!emailError} className="text-sm text-error">
                        Enter an email address like name@example.com.
                      </p>
                    </div>

                    <div className="grid gap-2">
                      <label htmlFor="fieldMessage" className="text-sm font-medium text-heading">
                        Message <span className="font-normal text-ink-3">(optional)</span>
                      </label>
                      <textarea
                        id="fieldMessage"
                        name="message"
                        rows={4}
                        placeholder="Ask about condition, measurements, straps, or availability…"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className={`${inputClass} min-h-28 resize-y`}
                      />
                    </div>

                    {submitError && (
                      <p className="text-sm text-error" role="alert">
                        {submitError}
                      </p>
                    )}

                    <button
                      type="submit"
                      id="inquirySubmit"
                      disabled={submitting}
                      aria-busy={submitting || undefined}
                      className="mt-2 inline-flex min-h-12 w-full cursor-pointer items-center justify-center bg-btn px-8 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98] disabled:cursor-progress disabled:opacity-65 md:w-auto md:justify-self-start"
                    >
                      {submitting ? 'Sending…' : 'Send inquiry'}
                    </button>
                  </form>
                </div>
              ) : (
                <div id="inquiryDone" role="status" aria-live="polite">
                  <h2
                    id="inquiryDoneTitle"
                    ref={doneTitleRef}
                    tabIndex={-1}
                    className="font-script text-[clamp(2.75rem,2rem+2vw,4rem)] leading-[1.08] font-normal text-heading focus:outline-none"
                  >
                    Inquiry sent
                  </h2>
                  <p id="inquiryDoneText" className="mt-3 text-base text-ink-2">
                    {doneMessage}
                  </p>
                  <button
                    type="button"
                    id="inquiryDoneClose"
                    onClick={closeInquiry}
                    className="mt-8 inline-flex min-h-12 w-full cursor-pointer items-center justify-center bg-btn px-8 text-[0.9375rem] font-medium tracking-[0.01em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98] md:w-auto"
                  >
                    Close
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
};
