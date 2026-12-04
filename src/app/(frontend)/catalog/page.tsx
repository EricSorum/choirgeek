import Link from 'next/link'
import { CatalogFiltersSidebar } from '@/components/CatalogFilters'
import { WorkCard } from '@/components/WorkCard'
import { getCatalogFacets, queryCatalog, type CatalogFilters } from '@/lib/catalog'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Catalog',
}

function buildPageHref(filters: CatalogFilters, targetPage: number): string {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.voicing) params.set('voicing', filters.voicing)
  if (filters.accompaniment) params.set('accompaniment', filters.accompaniment)
  if (filters.language) params.set('language', filters.language)
  if (filters.genre) params.set('genre', filters.genre)
  if (filters.period) params.set('period', filters.period)
  if (filters.difficulty) params.set('difficulty', filters.difficulty)
  if (filters.duration) params.set('duration', filters.duration)
  if (filters.sort) params.set('sort', filters.sort)
  params.set('page', String(targetPage))
  return `/catalog?${params.toString()}`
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
  }

  const [results, facets] = await Promise.all([
    queryCatalog(filters),
    getCatalogFacets(),
  ])

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            Choral Repertoire Catalog
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Showing {results.docs.length} of {results.totalDocs} compositions
            {filters.q ? ` matching “${filters.q}”` : ''}.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <CatalogFiltersSidebar
          filters={filters}
          languages={facets.languages}
          genres={facets.genres}
        />

        <section>
          {results.docs.length === 0 ? (
            <div className="rounded-xl border border-stone-200 bg-white p-10 text-center">
              <h2 className="text-lg font-semibold text-stone-900">No compositions matched</h2>
              <p className="mt-2 text-sm text-stone-600">
                Try broadening your voicing, difficulty, or keyword filters.
              </p>
              <Link
                href="/catalog"
                className="mt-4 inline-block rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
              >
                Reset all filters
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {results.docs.map((work) => (
                <WorkCard key={work.id} work={work} />
              ))}
            </div>
          )}

          {results.totalPages > 1 && (
            <nav
              aria-label="Catalog pagination"
              className="mt-8 flex items-center justify-between border-t border-stone-200 pt-5 text-sm"
            >
              <span className="text-stone-600">
                Page {results.page} of {results.totalPages}
              </span>
              <div className="flex gap-2">
                {results.hasPrevPage && results.prevPage && (
                  <Link
                    href={buildPageHref(filters, results.prevPage)}
                    className="rounded-lg border border-stone-200 bg-white px-3.5 py-1.5 font-medium text-stone-700 hover:bg-stone-50"
                  >
                    Previous
                  </Link>
                )}
                {results.hasNextPage && results.nextPage && (
                  <Link
                    href={buildPageHref(filters, results.nextPage)}
                    className="rounded-lg border border-stone-200 bg-white px-3.5 py-1.5 font-medium text-stone-700 hover:bg-stone-50"
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </section>
      </div>
    </main>
  )
}
