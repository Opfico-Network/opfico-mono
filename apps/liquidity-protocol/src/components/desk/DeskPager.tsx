import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type PaginationState = {
  page: number;
  pageSize: number;
  pageCount: number;
  total: number;
  from: number;
  to: number;
  slice: <T>(items: T[]) => T[];
  setPage: (page: number) => void;
  next: () => void;
  prev: () => void;
  reset: () => void;
};

/** Client-side pagination — resets to page 1 when `resetKey` changes. */
export function usePagination(
  total: number,
  pageSize = 12,
  resetKey?: string | number,
): PaginationState {
  const [page, setPageState] = useState(1);
  const pageCount = Math.max(1, Math.ceil(Math.max(0, total) / pageSize) || 1);

  useEffect(() => {
    setPageState(1);
  }, [resetKey, pageSize]);

  useEffect(() => {
    setPageState((p) => Math.min(Math.max(1, p), pageCount));
  }, [pageCount]);

  const pageSafe = Math.min(Math.max(1, page), pageCount);
  const from = total === 0 ? 0 : (pageSafe - 1) * pageSize + 1;
  const to = Math.min(total, pageSafe * pageSize);

  return useMemo(
    () => ({
      page: pageSafe,
      pageSize,
      pageCount,
      total,
      from,
      to,
      slice: <T,>(items: T[]) => items.slice((pageSafe - 1) * pageSize, pageSafe * pageSize),
      setPage: (n: number) => setPageState(Math.min(Math.max(1, n), pageCount)),
      next: () => setPageState((p) => Math.min(pageCount, p + 1)),
      prev: () => setPageState((p) => Math.max(1, p - 1)),
      reset: () => setPageState(1),
    }),
    [pageSafe, pageSize, pageCount, total, from, to],
  );
}

function pageWindow(current: number, count: number, span = 5): number[] {
  if (count <= span) return Array.from({ length: count }, (_, i) => i + 1);
  const half = Math.floor(span / 2);
  let start = Math.max(1, current - half);
  const end = Math.min(count, start + span - 1);
  start = Math.max(1, end - span + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/** Compact board pager — page numbers + range label. */
export function DeskPager({
  page,
  pageCount,
  total,
  from,
  to,
  onPage,
  onPrev,
  onNext,
  noun = 'items',
  className = '',
}: {
  page: number;
  pageCount: number;
  total: number;
  from: number;
  to: number;
  onPage: (page: number) => void;
  onPrev: () => void;
  onNext: () => void;
  noun?: string;
  className?: string;
}) {
  if (total <= 0) return null;

  const pages = pageWindow(page, pageCount);
  const showControls = pageCount > 1;

  return (
    <nav
      className={['pp-pager', className].filter(Boolean).join(' ')}
      aria-label="Pagination"
    >
      <p className="pp-pager__range" data-numeric>
        {from}–{to} of {total} {noun}
      </p>
      {showControls ? (
        <div className="pp-pager__controls">
          <button
            type="button"
            className="pp-pager__btn"
            disabled={page <= 1}
            onClick={onPrev}
            aria-label="Previous page"
          >
            <ChevronLeft size={15} strokeWidth={2} />
          </button>
          <ol className="pp-pager__pages">
            {pages[0] > 1 ? (
              <li>
                <button
                  type="button"
                  className="pp-pager__num"
                  onClick={() => onPage(1)}
                  aria-label="Page 1"
                >
                  1
                </button>
                {pages[0] > 2 ? <span className="pp-pager__ellipsis">…</span> : null}
              </li>
            ) : null}
            {pages.map((n) => (
              <li key={n}>
                <button
                  type="button"
                  className={['pp-pager__num', n === page ? 'is-active' : '']
                    .filter(Boolean)
                    .join(' ')}
                  aria-current={n === page ? 'page' : undefined}
                  onClick={() => onPage(n)}
                >
                  {n}
                </button>
              </li>
            ))}
            {pages[pages.length - 1] < pageCount ? (
              <li>
                {pages[pages.length - 1] < pageCount - 1 ? (
                  <span className="pp-pager__ellipsis">…</span>
                ) : null}
                <button
                  type="button"
                  className="pp-pager__num"
                  onClick={() => onPage(pageCount)}
                  aria-label={`Page ${pageCount}`}
                >
                  {pageCount}
                </button>
              </li>
            ) : null}
          </ol>
          <button
            type="button"
            className="pp-pager__btn"
            disabled={page >= pageCount}
            onClick={onNext}
            aria-label="Next page"
          >
            <ChevronRight size={15} strokeWidth={2} />
          </button>
        </div>
      ) : null}
    </nav>
  );
}
