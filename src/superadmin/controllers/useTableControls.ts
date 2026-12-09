import { useMemo, useState } from 'react';
import type { TableSelection } from '../views/ui/DataTable';

interface UseTableControlsOptions<T> {
  rows: T[];
  getRowId: (row: T) => string;
  initialPageSize?: number;
  initialSelectedIds?: string[];
  matches: (row: T, query: string) => boolean;
}

/** Shared state for searchable, selectable, paginated tables across Superadmin screens. */
export function useTableControls<T>({
  rows,
  getRowId,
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

  const total = filteredRows.length;
  const safePageCount = Math.max(1, Math.ceil(total / pageSize) || 1);
  const safePage = Math.min(Math.max(1, page), safePageCount);

  const visibleRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, safePage, pageSize]);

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
  const to = total === 0 ? 0 : Math.min(safePage * pageSize, total);

  return {
    search,
    setSearch,
    page: safePage,
    setPage,
    pageSize,
    setPageSize,
    pageCount: total === 0 ? 1 : safePageCount,
    from,
    to,
    total,
    filteredRows,
    visibleRows,
    selection,
    resetPage: () => setPage(1),
  };
}
