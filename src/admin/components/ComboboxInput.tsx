import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Plus, Search } from 'lucide-react';

export interface ComboboxOption {
  value: string;
  label: string;
}

interface ComboboxInputProps {
  label: string;
  value: string;
  options: ComboboxOption[];
  placeholder?: string;
  onChange: (value: string, label: string) => void;
}

/**
 * Searchable dropdown with custom entry creation.
 * Non-technical editors can pick an existing option or type any custom value (e.g. a new Maison).
 */
export const ComboboxInput: React.FC<ComboboxInputProps> = ({
  label,
  value,
  options,
  placeholder = 'Search or type custom value…',
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = options.find((o) => o.value.toLowerCase() === value.toLowerCase());
  const displayLabel = selectedOption?.label ?? value;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const filtered = options.filter(
    (o) =>
      o.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      o.value.toLowerCase().includes(query.trim().toLowerCase())
  );

  const trimmed = query.trim();
  const exactExists =
    trimmed !== '' &&
    options.some(
      (o) =>
        o.label.toLowerCase() === trimmed.toLowerCase() ||
        o.value.toLowerCase() === trimmed.toLowerCase()
    );

  const slugify = (raw: string) =>
    raw
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');

  return (
    <div ref={containerRef} className="relative grid gap-1.5">
      <label className="text-xs font-medium text-heading">{label}</label>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setQuery('');
        }}
        className="flex h-10 w-full cursor-pointer items-center justify-between border border-control bg-bg px-3 text-left text-sm text-ink transition-colors hover:border-gold focus:border-rose focus:outline-none"
      >
        <span className={displayLabel ? 'truncate text-ink' : 'text-ink-3'}>
          {displayLabel || placeholder}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute top-full right-0 left-0 z-40 mt-1 border border-control bg-surface shadow-lg">
          <div className="relative border-b border-hairline p-2">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-3.5 w-3.5 -translate-y-1/2 text-ink-3" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
              className="h-8 w-full border border-hairline bg-bg pr-2 pl-7 text-xs text-ink focus:border-rose focus:outline-none"
            />
          </div>

          <ul className="max-h-48 overflow-y-auto py-1" role="listbox">
            {filtered.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value, opt.label);
                    setOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                    opt.value.toLowerCase() === value.toLowerCase()
                      ? 'bg-[#122A55] font-medium text-white'
                      : 'text-ink hover:bg-subtle'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="font-mono text-[10px] opacity-65">{opt.value}</span>
                </button>
              </li>
            ))}

            {trimmed && !exactExists && (
              <li className="border-t border-hairline">
                <button
                  type="button"
                  onClick={() => {
                    const customKey = slugify(trimmed) || trimmed.toLowerCase();
                    onChange(customKey, trimmed);
                    setOpen(false);
                  }}
                  className="flex w-full cursor-pointer items-center gap-1.5 px-3 py-2 text-left text-xs font-medium text-accent-ink hover:bg-subtle"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add custom &ldquo;{trimmed}&rdquo;</span>
                </button>
              </li>
            )}

            {filtered.length === 0 && !trimmed && (
              <li className="px-3 py-2 text-xs text-ink-3">Type to search or add a custom entry.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};
