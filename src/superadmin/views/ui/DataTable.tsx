import React, { useEffect, useRef } from 'react';
import { RotateCcw, SearchX, X } from 'lucide-react';
import { cn } from '../../../lib/cn';
import { RowAction, RowActionsMenu } from './RowActionsMenu';

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  render: (row: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
  /** Applied to both th and td, e.g. a min width. */
  className?: string;
}

export interface TableSelection {
  selectedIds: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onClear?: () => void;
}

export interface BulkAction {
  label: string;
  icon?: React.ReactNode;
  onClick: (selectedIds: string[]) => void;
  danger?: boolean;
}

interface DataTableProps<T> {
  /** Visually hidden caption describing the table. */
  caption: string;
  columns: Column<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  /** Accessible label for the row (checkbox / actions), e.g. the person's name. */
  getRowLabel: (row: T) => string;
  selection?: TableSelection;
  /** Actions shown in the contextual bulk toolbar when 1+ rows are checked. */
  bulkActions?: BulkAction[];
  /** Highlighted row, e.g. the one shown in a detail drawer. */
  activeRowId?: string | null;
  onRowClick?: (row: T) => void;
  rowActions?: (row: T) => RowAction[];
  emptyState?: React.ReactNode;
  /** Optional callback to reset search/filters directly from the empty state. */
  onResetFilters?: () => void;
}

const alignClass = { left: 'text-left', center: 'text-center', right: 'text-right' };

const Checkbox: React.FC<{
  checked: boolean;
  indeterminate?: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, indeterminate, onChange, label }) => {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
      className="w-3.5 h-3.5 rounded border-slate-300 accent-blue-600 cursor-pointer"
    />
  );
};

export function DataTable<T>({
  caption,
  columns,
  rows,
  getRowId,
  getRowLabel,
  selection,
  bulkActions,
  activeRowId,
  onRowClick,
  rowActions,
  emptyState,
  onResetFilters,
}: DataTableProps<T>) {
  const ids = rows.map(getRowId);
  const selectedOnPage = selection ? ids.filter((id) => selection.selectedIds.has(id)).length : 0;
  const selectedCount = selection ? selection.selectedIds.size : 0;
  const colCount = columns.length + (selection ? 1 : 0) + (rowActions ? 1 : 0);

  return (
    <div className="space-y-2.5">
      {selection && selectedCount > 0 && (
        <div
          role="region"
          aria-label="Bulk actions"
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50/90 border border-blue-200/80 text-xs"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-bold tabular-nums">
              {selectedCount}
            </span>
            <span className="font-semibold text-blue-950">
              {selectedCount === 1 ? '1 item selected' : `${selectedCount} items selected`}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {bulkActions?.map((action) => (
              <button
                key={action.label}
                type="button"
                onClick={() => action.onClick(Array.from(selection.selectedIds))}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500',
                  action.danger
                    ? 'bg-white border-rose-200 text-rose-600 hover:bg-rose-50'
                    : 'bg-white border-blue-200 text-blue-700 hover:bg-blue-100/70',
                )}
              >
                {action.icon}
                {action.label}
              </button>
            ))}
            {selection.onClear && (
              <button
                type="button"
                onClick={selection.onClear}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:text-slate-900 hover:bg-white/80 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden />
                Clear
              </button>
            )}
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-[11.5px] border-separate border-spacing-0">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-[10.5px] font-bold text-slate-700">
              {selection && (
                <th scope="col" className="w-8 px-2.5 py-2.5 border-b border-slate-100 text-left">
                  <Checkbox
                    checked={rows.length > 0 && selectedOnPage === rows.length}
                    indeterminate={selectedOnPage > 0 && selectedOnPage < rows.length}
                    onChange={selection.onToggleAll}
                    label="Select all rows on this page"
                  />
                </th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    'px-2.5 py-2.5 border-b border-slate-100 whitespace-nowrap',
                    alignClass[c.align ?? 'left'],
                    c.className,
                  )}
                >
                  {c.header}
                </th>
              ))}
              {rowActions && (
                <th scope="col" className="w-12 px-2.5 py-2.5 border-b border-slate-100 text-center">
                  Action
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={colCount} className="px-4 py-10 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 max-w-xs mx-auto">
                    <span className="w-9 h-9 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center">
                      <SearchX className="w-4 h-4" aria-hidden />
                    </span>
                    <div className="text-xs font-semibold text-slate-700">
                      {emptyState ?? 'No records match the current search or filters.'}
                    </div>
                    {onResetFilters && (
                      <button
                        type="button"
                        onClick={onResetFilters}
                        className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-blue-600 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" aria-hidden />
                        Reset Search &amp; Filters
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
            {rows.map((row) => {
              const id = getRowId(row);
              const isActive = activeRowId === id;
              const label = getRowLabel(row);
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  onKeyDown={
                    onRowClick
                      ? (e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onRowClick(row);
                          }
                        }
                      : undefined
                  }
                  tabIndex={onRowClick ? 0 : undefined}
                  aria-selected={onRowClick ? isActive : undefined}
                  className={cn(
                    'transition-colors',
                    onRowClick &&
                      'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-500',
                    isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50/80',
                  )}
                >
                  {selection && (
                    <td className="px-2.5 py-2.5 border-b border-slate-100">
                      <Checkbox
                        checked={selection.selectedIds.has(id)}
                        onChange={() => selection.onToggle(id)}
                        label={`Select ${label}`}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      className={cn(
                        'px-2.5 py-2.5 border-b border-slate-100 text-slate-600 align-middle',
                        alignClass[c.align ?? 'left'],
                        c.className,
                      )}
                    >
                      {c.render(row)}
                    </td>
                  ))}
                  {rowActions && (
                    <td className="px-2.5 py-2.5 border-b border-slate-100 text-center">
                      <RowActionsMenu actions={rowActions(row)} label={`Actions for ${label}`} />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
