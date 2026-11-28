import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { buildPageItems, paginateMeta } from '../../lib/pagination';

interface TablePaginationProps {
  total: number;
  noun: string;
  currentPage: number;
  onPageChange: (page: number) => void;
  perPage: number;
  onPerPageChange: (perPage: number) => void;
  perPageOptions?: number[];
}

export const TablePagination: React.FC<TablePaginationProps> = ({
  total,
  noun,
  currentPage,
  onPageChange,
  perPage,
  onPerPageChange,
  perPageOptions = [5, 10, 25, 50],
}) => {
  const { pageCount, safePage, from, to } = paginateMeta(total, currentPage, perPage);
  const items = buildPageItems(safePage, pageCount);

  const go = (page: number) => {
    const next = Math.min(Math.max(1, page), pageCount);
    if (next !== currentPage) onPageChange(next);
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
      <p className="text-[11px] text-slate-500 font-medium" aria-live="polite">
        {total === 0 ? (
          <>No {noun}</>
        ) : (
          <>
            Showing{' '}
            <span className="font-bold text-slate-700">
              {from.toLocaleString('en-US')} &ndash; {to.toLocaleString('en-US')}
            </span>{' '}
            of <span className="font-bold text-slate-700">{total.toLocaleString('en-US')}</span> {noun}
          </>
        )}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => go(safePage - 1)}
            disabled={safePage <= 1}
            className="w-7 h-7 rounded-lg border border-slate-200/80 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {items.map((item, i) =>
            item === 'gap' ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-slate-400">
                ...
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => go(item)}
                aria-current={item === safePage ? 'page' : undefined}
                className={`w-7 h-7 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  item === safePage
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => go(safePage + 1)}
            disabled={safePage >= pageCount}
            className="w-7 h-7 rounded-lg border border-slate-200/80 flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            aria-label="Next page"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <select
          value={perPage}
          onChange={(e) => {
            onPerPageChange(Number(e.target.value));
            onPageChange(1);
          }}
          className="px-2.5 py-1 rounded-lg border border-slate-200/80 bg-white text-[11px] font-semibold text-slate-600 cursor-pointer focus:outline-none"
          aria-label="Items per page"
        >
          {perPageOptions.map((n) => (
            <option key={n} value={n}>
              {n} / page
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};
