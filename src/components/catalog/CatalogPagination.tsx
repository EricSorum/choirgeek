import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'
import { buildCatalogUrl, type CatalogFilters } from '@/lib/catalog-url'

interface Props {
  filters: CatalogFilters
  page: number
  totalPages: number
  totalDocs: number
  startIndex: number
  endIndex: number
}

function getPageWindow(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const pages: Array<number | 'ellipsis'> = [1]
  if (current > 3) pages.push('ellipsis')
  const start = Math.max(2, current - 1)
  const end = Math.min(total - 1, current + 1)
  for (let p = start; p <= end; p += 1) {
    pages.push(p)
  }
  if (current < total - 2) pages.push('ellipsis')
  pages.push(total)
  return pages
}

export function CatalogPagination({
  filters,
  page,
  totalPages,
  totalDocs,
  startIndex,
  endIndex,
}: Props) {
  if (totalDocs === 0) return null

  const pageWindow = getPageWindow(page, totalPages)

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-stone-200 pt-4 sm:flex-row">
      <p className="text-xs text-stone-600 tabular-nums">
        Showing <span className="font-semibold text-stone-900">{startIndex}–{endIndex}</span> of{' '}
        <span className="font-semibold text-stone-900">{totalDocs}</span> compositions
      </p>

      {totalPages > 1 && (
        <Pagination className="mx-0 w-auto justify-end">
          <PaginationContent>
            {page > 1 && (
              <PaginationItem>
                <PaginationPrevious
                  href={buildCatalogUrl(filters, { page: page - 1 })}
                  aria-label="Go to previous page"
                />
              </PaginationItem>
            )}

            {pageWindow.map((item, idx) =>
              item === 'ellipsis' ? (
                <PaginationItem key={`ellipsis-${idx}`}>
                  <PaginationEllipsis />
                </PaginationItem>
              ) : (
                <PaginationItem key={item}>
                  <PaginationLink
                    href={buildCatalogUrl(filters, { page: item })}
                    isActive={item === page}
                    className="h-8 w-8 text-xs"
                  >
                    {item}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}

            {page < totalPages && (
              <PaginationItem>
                <PaginationNext
                  href={buildCatalogUrl(filters, { page: page + 1 })}
                  aria-label="Go to next page"
                />
              </PaginationItem>
            )}
          </PaginationContent>
        </Pagination>
      )}
    </div>
  )
}
