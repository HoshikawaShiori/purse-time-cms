import React, { useEffect, useRef, useState } from 'react';
import { useShowroom } from '../../context/ShowroomContext';
import { catalogService } from '../../services/catalog/catalogService';
import { CloseIcon } from '../common/Icons';

const BLANK_IMG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const InquiryModal: React.FC = () => {
  const { inquiryOpen, inquiryPiece, closeInquiry } = useShowroom();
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

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside =
      e.clientX >= rect.left &&
      e.clientX <= rect.right &&
      e.clientY >= rect.top &&
      e.clientY <= rect.bottom;
    if (!inside) closeInquiry();
  };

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
      await catalogService.submitInquiry({
        pieceId: inquiryPiece?.id,
        pieceSlug: inquiryPiece?.slug,
        pieceName: inquiryPiece?.fullName,
        name: name.trim(),
        email: email.trim(),
        message: message.trim() || undefined,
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

  const isGeneral = !inquiryPiece;
  const inputClass =
    'min-h-12 w-full border border-control bg-surface px-3.5 py-3 text-ink transition-[border-color,box-shadow] duration-150 ease-showroom hover:border-gold focus-visible:border-rose focus-visible:shadow-[0_0_0_3px_rgba(212,74,108,0.22)] focus-visible:outline-none aria-[invalid=true]:border-error';

  return (
    <dialog
      ref={dialogRef}
      id="inquiry"
      aria-labelledby="inquiryTitle"
      onClick={handleBackdropClick}
      onCancel={(e) => {
        e.preventDefault();
        closeInquiry();
      }}
      className={`dialog-anim m-auto max-h-[calc(100dvh-32px)] overflow-hidden border border-gold bg-surface p-0 text-ink shadow-[0_32px_64px_-24px_rgba(18,42,85,0.45)] ${
        isGeneral ? 'w-[min(560px,calc(100vw-32px))]' : 'w-[min(880px,calc(100vw-32px))]'
      }`}
    >
      <div
        className={`grid max-h-[calc(100dvh-34px)] overflow-y-auto md:overflow-hidden ${
          isGeneral ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-[300px_1fr]'
        }`}
      >
        {!isGeneral && (
          <aside
            id="inquiryPiece"
            className="grid grid-cols-[64px_1fr] items-center gap-3 border-b border-hairline bg-subtle py-4 pr-16 pl-5 md:grid-cols-1 md:content-start md:gap-4 md:border-r md:border-b-0 md:p-6"
          >
            <img
              id="inquiryImage"
              src={inquiryPiece?.image ?? BLANK_IMG}
              alt={inquiryPiece?.fullName ?? ''}
              width={600}
              height={750}
              className="aspect-square w-16 bg-raised object-cover md:aspect-[4/5] md:w-full"
            />
            <div>
              <p id="inquiryPieceName" className="font-serif text-lg leading-snug font-bold text-heading">
                {inquiryPiece.fullName}
              </p>
              <p id="inquiryPieceMeta" className="hidden text-sm text-ink-2 md:block">
                {inquiryPiece.origin} · {inquiryPiece.spec}
              </p>
            </div>
          </aside>
        )}

        <div className="relative p-5 md:overflow-y-auto md:p-10">
          <button
            type="button"
            id="inquiryClose"
            aria-label="Close"
            onClick={closeInquiry}
            className="absolute top-2.5 right-2.5 inline-grid h-11 w-11 cursor-pointer place-items-center border border-transparent text-ink transition-colors duration-150 ease-showroom hover:border-gold hover:bg-raised md:top-4 md:right-4"
          >
            <CloseIcon />
          </button>

          {!doneMessage ? (
            <div id="inquiryFormView">
              <h2
                id="inquiryTitle"
                className="pr-12 font-script text-4xl leading-[1.15] font-semibold text-heading text-balance"
              >
                {inquiryPiece ? `Inquire about the ${inquiryPiece.fullName}` : 'Send an inquiry'}
              </h2>
              <p id="inquiryLead" className="mt-2 text-[0.9375rem] text-ink-2">
                {inquiryPiece
                  ? 'This piece is attached to your message. We reply by email.'
                  : 'Tell us what you are looking for. We reply by email.'}
              </p>

              <form id="inquiryForm" noValidate onSubmit={handleSubmit} className="mt-6 grid gap-4 md:mt-7 md:gap-5">
                <div className="grid gap-1.5">
                  <label htmlFor="fieldName" className="text-sm font-bold text-heading">
                    Name
                  </label>
                  <input
                    ref={nameRef}
                    id="fieldName"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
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

                <div className="grid gap-1.5">
                  <label htmlFor="fieldEmail" className="text-sm font-bold text-heading">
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

                <div className="grid gap-1.5">
                  <label htmlFor="fieldMessage" className="text-sm font-bold text-heading">
                    Message <span className="font-normal text-ink-3">(optional)</span>
                  </label>
                  <textarea
                    id="fieldMessage"
                    name="message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className={`${inputClass} min-h-[88px] resize-y md:min-h-28`}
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
                  className="mt-1 inline-flex min-h-12 w-full cursor-pointer items-center justify-center bg-btn px-6 font-bold tracking-[0.02em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98] disabled:cursor-progress disabled:opacity-65 md:w-auto md:justify-self-start"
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
                className="pr-12 font-script text-4xl leading-[1.15] font-semibold text-heading focus:outline-none"
              >
                Inquiry sent
              </h2>
              <p id="inquiryDoneText" className="mt-2 text-[0.9375rem] text-ink-2">
                {doneMessage}
              </p>
              <button
                type="button"
                id="inquiryDoneClose"
                onClick={closeInquiry}
                className="mt-8 inline-flex min-h-12 w-full cursor-pointer items-center justify-center bg-btn px-6 font-bold tracking-[0.02em] text-btn-ink transition-colors duration-150 ease-showroom hover:bg-btn-hover active:scale-[0.98] md:w-auto"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
};
