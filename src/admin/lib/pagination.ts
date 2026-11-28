/** Compact page list: 1 2 3 4 … N (matches admin table mockups). */
export function buildPageItems(page: number, pageCount: number): (number | 'gap')[] {
  const total = Math.max(1, pageCount);
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);

  const items: (number | 'gap')[] = [];
  const windowStart = Math.max(1, Math.min(page - 1, total - 3));
  const windowEnd = Math.min(total, windowStart + 3);

  if (windowStart > 1) {
    items.push(1);
    if (windowStart > 2) items.push('gap');
  }
  for (let p = windowStart; p <= windowEnd; p++) items.push(p);
  if (windowEnd < total) {
    if (windowEnd < total - 1) items.push('gap');
    items.push(total);
  }
  return items;
}

export function paginateMeta(total: number, page: number, perPage: number) {
  const safePerPage = Math.max(1, perPage);
  const pageCount = Math.max(1, Math.ceil(Math.max(0, total) / safePerPage));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = total === 0 ? 0 : (safePage - 1) * safePerPage;
  const end = total === 0 ? 0 : Math.min(start + safePerPage, total);
  return {
    pageCount,
    safePage,
    from: total === 0 ? 0 : start + 1,
    to: end,
    start,
    end,
  };
}
