import React from 'react';
import { ArrowLeftIcon, ArrowRightIcon } from './Icons';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}

function buildPageList(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

/**
 * Sharp-edged editorial pagination bar matching the Purse TIME luxury design system.
 */
export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  itemLabel = 'bags',
}) => {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);
  const pageNumbers = buildPageList(currentPage, totalPages);

  return (
    <nav
      aria-label="Collection pagination"
      className="pt-pagination mt-12 flex flex-col items-center justify-between gap-4 border-t border-hairline pt-8 sm:flex-row"
    >
      <p className="text-sm text-ink-3">
        Showing <span className="font-medium text-heading">{startItem}–{endItem}</span> of{' '}
        <span className="font-medium text-heading">{totalItems}</span> {itemLabel} · Page{' '}
        {currentPage} of {totalPages}
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
          className="pt-page-btn inline-flex min-h-11 cursor-pointer items-center gap-2 border border-control bg-transparent px-4 text-sm font-medium text-heading transition-colors duration-150 ease-showroom hover:border-gold hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          <span>Previous</span>
        </button>

        {pageNumbers.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="inline-grid min-h-11 min-w-9 place-items-center text-sm text-ink-3"
            >
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              aria-current={entry === currentPage ? 'page' : undefined}
              onClick={() => onPageChange(entry)}
              className={`pt-page-btn inline-grid min-h-11 min-w-11 cursor-pointer place-items-center border px-3 text-sm font-medium transition-colors duration-150 ease-showroom ${
                entry === currentPage
                  ? 'border-btn bg-btn text-btn-ink'
                  : 'border-control bg-transparent text-ink hover:border-gold hover:bg-raised'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
          className="pt-page-btn inline-flex min-h-11 cursor-pointer items-center gap-2 border border-control bg-transparent px-4 text-sm font-medium text-heading transition-colors duration-150 ease-showroom hover:border-gold hover:bg-raised disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next</span>
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
      </div>
    </nav>
  );
};
