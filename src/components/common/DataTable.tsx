import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { PageResponse } from '../../types';
import { getPaginationRange } from '../../utils/queryParams';
import { EmptyState, ErrorBanner } from './FeedbackStates';

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortKey?: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  pageData: PageResponse<T> | null;
  loading: boolean;
  error: string | null;
  onRetry?: () => void;
  sort?: string;
  onSortChange?: (nextSort: string) => void;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  getRowKey: (row: T) => string | number;
  onRowClick?: (row: T) => void;
}

export function DataTable<T>({
  columns,
  pageData,
  loading,
  error,
  onRetry,
  sort,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust your search or filters, or create a new record.',
  emptyActionLabel,
  onEmptyAction,
  getRowKey,
  onRowClick,
}: DataTableProps<T>) {
  if (error) {
    return <ErrorBanner message={error} onRetry={onRetry} />;
  }

  const rows = pageData?.content ?? [];
  const currentPage = pageData?.number ?? 0;
  const pageSize = pageData?.size ?? 10;
  const totalElements = pageData?.totalElements ?? 0;
  const totalPages = pageData?.totalPages ?? 1;
  const { start, end } = getPaginationRange(currentPage, pageSize, totalElements);

  const [activeSortField, activeSortDir] = (sort ?? '').split(',');

  const handleSort = (sortKey?: string) => {
    if (!sortKey || !onSortChange) return;
    if (activeSortField === sortKey) {
      const nextDir = activeSortDir === 'asc' ? 'desc' : 'asc';
      onSortChange(`${sortKey},${nextDir}`);
    } else {
      onSortChange(`${sortKey},asc`);
    }
  };

  if (!loading && rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80">
              {columns.map((col) => {
                const isSorted = col.sortKey && activeSortField === col.sortKey;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-xs font-semibold text-slate-600 whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.sortKey && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.sortKey)}
                        className={`inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:underline ${
                          col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{col.header}</span>
                        {isSorted ? (
                          activeSortDir === 'desc' ? (
                            <ArrowDown className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                          ) : (
                            <ArrowUp className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading
              ? Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={`skeleton-${idx}`} className="h-12">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3">
                        <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr
                    key={getRowKey(row)}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`transition-colors hover:bg-slate-50/80 ${
                      onRowClick ? 'cursor-pointer' : ''
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 text-slate-700 ${
                          col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                        }`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {pageData && totalElements > 0 && (
        <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
            <span>
              Showing <strong className="font-medium text-slate-900">{start}</strong>–
              <strong className="font-medium text-slate-900">{end}</strong> of{' '}
              <strong className="font-medium text-slate-900">{totalElements}</strong> records
            </span>
            {onPageSizeChange && (
              <label className="inline-flex items-center gap-1.5">
                <span>Rows:</span>
                <select
                  aria-label="Rows per page"
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-teal-700 focus:outline-none"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                </select>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 tabular-nums">
              Page {currentPage + 1} of {totalPages}
            </span>
            <button
              type="button"
              disabled={pageData.first}
              onClick={() => onPageChange(currentPage - 1)}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={pageData.last}
              onClick={() => onPageChange(currentPage + 1)}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
