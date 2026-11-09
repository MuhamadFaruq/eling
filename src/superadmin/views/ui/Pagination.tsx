import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { SelectField } from './FilterBar';

interface PaginationProps {
  from: number;
  to: number;
  total: number;
  /** Plural noun for the summary, e.g. "institutions". */
  noun: string;
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  pageSize: number;
  pageSizeOptions: number[];
  onPageSizeChange: (size: number) => void;
}

/** 1 2 3 4 5 … N — matches the mockup's compact numbering. */
function pageItems(page: number, pageCount: number): (number | 'gap')[] {
  if (pageCount <= 6) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const start = Math.max(1, Math.min(page - 2, pageCount - 5));
  const end = start + 4;
  const items: (number | 'gap')[] = [];
  if (start > 1) items.push(1);
  if (start > 2) items.push('gap');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < pageCount - 1) items.push('gap');
  items.push(pageCount);
  return items;
}

const fmt = (n: number) => n.toLocaleString('en-US');

export const Pagination: React.FC<PaginationProps> = ({
  from,
  to,
  total,
  noun,
  page,
  pageCount,
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
}) => {
  const btn =
    'min-w-8 h-8 px-2 rounded-lg border text-xs font-semibold flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500';
  return (
    <nav aria-label="Pagination" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
      <p className="text-[11.5px] text-slate-600" aria-live="polite">
        {total === 0 ? `No ${noun}` : `Showing ${fmt(from)} - ${fmt(to)} of ${fmt(total)} ${noun}`}
      </p>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className={cn(btn, 'border-slate-200 bg-white text-slate-600 enabled:hover:bg-slate-50 enabled:cursor-pointer disabled:opacity-40')}
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden />
          </button>
          {pageItems(page, Math.max(pageCount, 1)).map((item, i) =>
            item === 'gap' ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-slate-400" aria-hidden>
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Page ${item}`}
                className={cn(
                  btn,
                  'cursor-pointer',
                  item === page
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50',
                )}
              >
                {fmt(item)}
              </button>
            ),
          )}
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            aria-label="Next page"
            className={cn(btn, 'border-slate-200 bg-white text-slate-600 enabled:hover:bg-slate-50 enabled:cursor-pointer disabled:opacity-40')}
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden />
          </button>
        </div>
        <SelectField
          label="Rows per page"
          hideLabel
          value={String(pageSize)}
          options={pageSizeOptions.map((n) => ({ value: String(n), label: `${n} / page` }))}
          onChange={(v) => onPageSizeChange(Number(v))}
          className="w-[96px]"
        />
      </div>
    </nav>
  );
};
