import { CatalogPagination } from '@/components/catalog/CatalogPagination'
import { CatalogTable } from '@/components/catalog/CatalogTable'
import { CatalogToolbar } from '@/components/catalog/CatalogToolbar'
import { getCatalogFacets, queryCatalog, type CatalogFilters } from '@/lib/catalog'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Catalog',
}

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const str = (key: string) => {
    const val = raw[key]
    return typeof val === 'string' ? val : Array.isArray(val) ? val[0] : undefined
  }

  const perPageRaw = Number.parseInt(str('perPage') ?? '25', 10)
  const perPage = perPageRaw === 50 ? 50 : 25

  const filters: CatalogFilters = {
    q: str('q'),
    voicing: str('voicing'),
    accompaniment: str('accompaniment'),
    language: str('language'),
    genre: str('genre'),
    period: str('period'),
    difficulty: str('difficulty'),
    duration: str('duration'),
    sort: str('sort') ?? 'rating',
    page: Math.max(1, Number.parseInt(str('page') ?? '1', 10) || 1),
    perPage,
  }

  const [results, facets] = await Promise.all([
    queryCatalog(filters),
    getCatalogFacets(),
  ])

  const currentPage = results.page ?? 1
  const totalPages = results.totalPages ?? 1
  const totalDocs = results.totalDocs
  const startIndex = totalDocs === 0 ? 0 : (currentPage - 1) * perPage + 1
  const endIndex = totalDocs === 0 ? 0 : startIndex + results.docs.length - 1

  return (
    <main className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Choral Repertoire Catalog
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            Browse, search, and compare canonical choral works by composer, period, genre, language, and forces.
          </p>
        </div>
        <p className="text-xs text-slate-600 tabular-nums">
          {totalDocs === 0 ? (
            '0 compositions'
          ) : (
            <>
              <span className="font-semibold text-slate-900">{startIndex}–{endIndex}</span> of{' '}
              <span className="font-semibold text-slate-900">{totalDocs}</span> compositions
              {filters.q ? ` matching “${filters.q}”` : ''}
            </>
          )}
        </p>
      </header>

      <CatalogToolbar
        filters={filters}
        languages={facets.languages}
        genres={facets.genres}
      />

      <CatalogTable
        works={results.docs}
        filters={filters}
        startIndex={startIndex}
      />

      <CatalogPagination
        filters={filters}
        page={currentPage}
        totalPages={totalPages}
        totalDocs={totalDocs}
        startIndex={startIndex}
        endIndex={endIndex}
      />
    </main>
  )
}
