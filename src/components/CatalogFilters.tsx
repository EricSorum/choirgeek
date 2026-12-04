import Link from 'next/link'
import {
  ACCOMPANIMENT_OPTIONS,
  DIFFICULTY_OPTIONS,
  DURATION_BUCKETS,
  PERIOD_OPTIONS,
  VOICING_OPTIONS,
} from '@/lib/constants'
import type { CatalogFilters } from '@/lib/catalog'
import type { Genre, Language } from '@/payload-types'

interface Props {
  filters: CatalogFilters
  languages: Language[]
  genres: Genre[]
}

export function CatalogFiltersSidebar({ filters, languages, genres }: Props) {
  const hasActiveFilters = Boolean(
    filters.q ||
      filters.voicing ||
      filters.accompaniment ||
      filters.language ||
      filters.genre ||
      filters.period ||
      filters.difficulty ||
      filters.duration,
  )

  return (
    <aside className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-800">
          Filter Repertoire
        </h2>
        {hasActiveFilters && (
          <Link href="/catalog" className="text-xs font-medium text-amber-900 hover:underline">
            Clear all
          </Link>
        )}
      </div>

      <form action="/catalog" method="get" className="mt-4 space-y-4">
        <div>
          <label htmlFor="filter-q" className="block text-xs font-medium text-stone-600">
            Search
          </label>
          <input
            id="filter-q"
            name="q"
            type="search"
            defaultValue={filters.q ?? ''}
            placeholder="Title, composer, text…"
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="filter-voicing" className="block text-xs font-medium text-stone-600">
            Voicing
          </label>
          <select
            id="filter-voicing"
            name="voicing"
            defaultValue={filters.voicing ?? ''}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="">All voicings</option>
            {VOICING_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-accompaniment" className="block text-xs font-medium text-stone-600">
            Accompaniment
          </label>
          <select
            id="filter-accompaniment"
            name="accompaniment"
            defaultValue={filters.accompaniment ?? ''}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="">Any accompaniment</option>
            {ACCOMPANIMENT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-difficulty" className="block text-xs font-medium text-stone-600">
            Difficulty
          </label>
          <select
            id="filter-difficulty"
            name="difficulty"
            defaultValue={filters.difficulty ?? ''}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="">Any difficulty</option>
            {DIFFICULTY_OPTIONS.map((o) => (
              <option key={o.value} value={String(o.value)}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-duration" className="block text-xs font-medium text-stone-600">
            Duration
          </label>
          <select
            id="filter-duration"
            name="duration"
            defaultValue={filters.duration ?? ''}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="">Any duration</option>
            {DURATION_BUCKETS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-language" className="block text-xs font-medium text-stone-600">
            Language
          </label>
          <select
            id="filter-language"
            name="language"
            defaultValue={filters.language ?? ''}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="">All languages</option>
            {languages.map((lang) => (
              <option key={lang.id} value={lang.slug}>
                {lang.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-genre" className="block text-xs font-medium text-stone-600">
            Genre / Form
          </label>
          <select
            id="filter-genre"
            name="genre"
            defaultValue={filters.genre ?? ''}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="">All genres</option>
            {genres.map((g) => (
              <option key={g.id} value={g.slug}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-period" className="block text-xs font-medium text-stone-600">
            Era / Period
          </label>
          <select
            id="filter-period"
            name="period"
            defaultValue={filters.period ?? ''}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="">All periods</option>
            {PERIOD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-sort" className="block text-xs font-medium text-stone-600">
            Sort by
          </label>
          <select
            id="filter-sort"
            name="sort"
            defaultValue={filters.sort ?? 'rating'}
            className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          >
            <option value="rating">Highest Rated</option>
            <option value="reviews">Most Rated</option>
            <option value="title">Title (A–Z)</option>
            <option value="recent">Recently Added</option>
          </select>
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-800"
        >
          Apply Filters
        </button>
      </form>
    </aside>
  )
}
