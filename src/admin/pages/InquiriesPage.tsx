import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ExternalLink, Mail, Search } from 'lucide-react';
import type { InquiryRecord, InquiryStatus } from '../../types/admin';
import { useAdminToast } from '../components/useAdminToast';
import { adminApiProvider } from '../providers/adminApiProvider';

export const InquiriesPage: React.FC = () => {
  const toast = useAdminToast();
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [filter, setFilter] = useState<'all' | InquiryStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notesSaved, setNotesSaved] = useState(false);
  const saveTimer = useRef<number | null>(null);

  const load = async () => {
    const list = await adminApiProvider.listInquiries();
    setInquiries(list);
    if (!selectedId && list[0]) setSelectedId(list[0].id);
  };

  useEffect(() => {
    void load();
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(
    () => ({
      all: inquiries.length,
      new: inquiries.filter((i) => i.status === 'new').length,
      replied: inquiries.filter((i) => i.status === 'replied').length,
      archived: inquiries.filter((i) => i.status === 'archived').length,
    }),
    [inquiries]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((i) => {
      if (filter !== 'all' && i.status !== filter) return false;
      if (!q) return true;
      return `${i.name} ${i.email} ${i.pieceName ?? ''} ${i.message ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [inquiries, filter, search]);

  const selected = visible.find((i) => i.id === selectedId) ?? visible[0] ?? null;

  const updateStatus = async (id: string, status: InquiryStatus) => {
    try {
      await adminApiProvider.updateInquiry(id, { status });
      await load();
      window.dispatchEvent(new Event('pt:inquiries-updated'));
      toast.success(`Inquiry marked as ${status}.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to update inquiry status.',
        'Update failed'
      );
    }
  };

  const updateNotes = (id: string, notes: string) => {
    setNotesSaved(false);
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, notes } : i)));
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try {
        await adminApiProvider.updateInquiry(id, { notes });
        setNotesSaved(true);
        window.setTimeout(() => setNotesSaved(false), 2000);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Unable to save internal notes.',
          'Notes not saved'
        );
      }
    }, 300);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-heading">
            Inquiries
          </h1>
          <p className="mt-1 font-sans text-sm text-ink-2">
            Read and reply to customer questions about handbags or general requests.
          </p>
        </div>
        <div className="flex flex-wrap gap-1 border border-hairline bg-surface p-0.5 text-xs">
          {(['all', 'new', 'replied', 'archived'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`cursor-pointer px-3 py-1.5 font-medium capitalize transition-colors ${
                filter === st ? 'bg-[#122A55] text-white' : 'text-ink-2 hover:text-heading'
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>
      </div>

      {/* Search bar + reconciled total */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, or handbag…"
            className="h-10 w-full border border-control bg-surface pr-3 pl-9 text-xs text-ink focus:border-rose focus:outline-none"
          />
        </div>
        <p className="text-xs text-ink-3">
          Showing <span className="font-medium text-heading">{visible.length}</span> of{' '}
          <span className="font-medium text-heading">{inquiries.length}</span>{' '}
          {inquiries.length === 1 ? 'inquiry' : 'inquiries'}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className="divide-y divide-hairline border border-hairline bg-surface">
          {visible.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-xs font-medium text-heading">No matching inquiries.</p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearch('');
                }}
                className="mt-3 cursor-pointer text-xs font-medium text-accent-ink underline hover:text-heading"
              >
                Clear filter
              </button>
            </div>
          ) : (
            visible.map((inq) => (
              <button
                key={inq.id}
                type="button"
                onClick={() => {
                  setSelectedId(inq.id);
                  setNotesSaved(false);
                }}
                className={`block w-full cursor-pointer p-4 text-left transition-colors ${
                  selected?.id === inq.id ? 'bg-[#B53555]/8' : 'hover:bg-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium text-heading">{inq.name}</p>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                      inq.status === 'new'
                        ? 'bg-[#B53555]/15 text-accent-ink'
                        : inq.status === 'replied'
                          ? 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]'
                          : 'bg-raised text-ink-3'
                    }`}
                  >
                    {inq.status}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-ink-2">{inq.pieceName ?? 'General inquiry'}</p>
                <p className="mt-1 line-clamp-2 text-xs text-ink-3">{inq.message}</p>
              </button>
            ))
          )}
        </div>

        {selected ? (
          <div className="grid content-start gap-5 border border-hairline bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-hairline pb-4">
              <div>
                <h2 className="text-lg font-semibold text-heading">{selected.name}</h2>
                <p className="text-sm text-ink-2">{selected.email}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-3">
                  Received {new Date(selected.receivedAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(
                    `Purse TIME — ${selected.pieceName ?? 'Showroom Inquiry'}`
                  )}`}
                  className="inline-flex h-9 items-center gap-1.5 bg-[#122A55] px-3.5 text-xs font-medium text-white hover:bg-[#B53555]"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Reply by Email
                </a>
                <select
                  aria-label="Inquiry status"
                  value={selected.status}
                  onChange={(e) => void updateStatus(selected.id, e.target.value as InquiryStatus)}
                  className="h-9 border border-control bg-bg px-2.5 text-xs text-ink"
                >
                  <option value="new">New</option>
                  <option value="replied">Replied</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            {selected.pieceName && (
              <div className="flex items-center justify-between border border-hairline bg-subtle px-4 py-3 text-xs">
                <span>
                  Attached Handbag: <strong className="text-heading">{selected.pieceName}</strong>
                </span>
                  {selected.pieceSlug && (
                  <a
                    href={`/product/${encodeURIComponent(selected.pieceSlug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent-ink underline"
                  >
                    Open product page <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}

            <div>
              <p className="mb-1.5 text-xs font-medium text-ink-3">Message</p>
              <p className="border border-hairline bg-bg p-4 text-sm leading-relaxed text-ink">
                {selected.message || 'No message provided.'}
              </p>
            </div>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="internal-notes" className="text-xs font-medium text-heading">
                  Internal Showroom Notes
                </label>
                {notesSaved && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D] dark:text-[#4ADE80]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    Saved
                  </span>
                )}
              </div>
              <textarea
                id="internal-notes"
                rows={3}
                value={selected.notes ?? ''}
                onChange={(e) => updateNotes(selected.id, e.target.value)}
                placeholder="Add private follow-up notes for your team (auto-saves as you type)…"
                className="w-full resize-y border border-control bg-bg p-3 text-sm text-ink focus:border-rose focus:outline-none"
              />
            </div>
          </div>
        ) : (
          <div className="border border-hairline bg-surface p-10 text-center text-sm text-ink-3">
            Select an inquiry from the left list to read details and reply.
          </div>
        )}
      </div>
    </div>
  );
};
