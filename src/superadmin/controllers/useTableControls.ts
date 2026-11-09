import { useMemo, useState } from 'react';
import type { TableSelection } from '../views/ui/DataTable';

interface UseTableControlsOptions<T> {
  rows: T[];
  getRowId: (row: T) => string;
  /** Total record count represented by the dataset when unfiltered (for mockup pagination display). */
  virtualTotal?: number;
  initialPageSize?: number;
  initialSelectedIds?: string[];
  matches: (row: T, query: string) => boolean;
}

/**
 * Shared state for searchable, selectable, paginated tables across Superadmin screens.
 * When no search/filter is active, `total` reflects `virtualTotal` so the pagination bar
 * shows the exact platform totals from the design (e.g. "Showing 1 - 8 of 1,428 users").
 */
export function useTableControls<T>({
  rows,
  getRowId,
  virtualTotal,
  initialPageSize = 8,
  initialSelectedIds = [],
  matches,
}: UseTableControlsOptions<T>) {
  const [search, setSearchState] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(initialSelectedIds));

  const setSearch = (value: string) => {
    setSearchState(value);
    setPage(1);
  };

  const setPageSize = (size: number) => {
    setPageSizeState(size);
    setPage(1);
  };

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => matches(r, q));
  }, [rows, search, matches]);

  const isFiltered = filteredRows.length !== rows.length || search.trim().length > 0;
  const total = isFiltered ? filteredRows.length : (virtualTotal ?? filteredRows.length);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, pageCount);

  const visibleRows = useMemo(() => {
    if (isFiltered || filteredRows.length > pageSize) {
      const start = (safePage - 1) * pageSize;
      return filteredRows.slice(start, start + pageSize);
    }
    return filteredRows;
  }, [filteredRows, isFiltered, safePage, pageSize]);

  const selection: TableSelection = {
    selectedIds,
    onToggle: (id: string) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    onToggleAll: () => {
      const ids = visibleRows.map(getRowId);
      const allSelected = ids.length > 0 && ids.every((id) => selectedIds.has(id));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
        return next;
      });
    },
    onClear: () => setSelectedIds(new Set()),
  };

  const from = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = total === 0 ? 0 : Math.min(safePage * pageSize, isFiltered ? total : Math.max(visibleRows.length, safePage * pageSize));

  return {
    search,
    setSearch,
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    pageCount,
    from,
    to: Math.min(to, total),
    total,
    visibleRows,
    selection,
    resetPage: () => setPage(1),
  };
}
