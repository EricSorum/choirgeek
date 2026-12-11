export interface CatalogFilters {
  q?: string
  voicing?: string
  accompaniment?: string
  language?: string
  genre?: string
  period?: string
  difficulty?: string
  duration?: string
  sort?: string
  page?: number
  perPage?: number
}

export const SORT_OPTIONS = [
  { label: 'Highest Rated', value: 'rating' },
  { label: 'Most Rated', value: 'reviews' },
  { label: 'Title (A–Z)', value: 'title' },
  { label: 'Title (Z–A)', value: '-title' },
  { label: 'Composer (A–Z)', value: 'composer' },
  { label: 'Composer (Z–A)', value: '-composer' },
  { label: 'Period (Chronological)', value: 'period' },
  { label: 'Duration (Shortest)', value: 'duration' },
  { label: 'Duration (Longest)', value: '-duration' },
  { label: 'Recently Added', value: 'recent' },
] as const

export const PER_PAGE_OPTIONS = [25, 50] as const

export function buildCatalogUrl(
  base: CatalogFilters,
  overrides: Partial<CatalogFilters> = {},
): string {
  const merged: CatalogFilters = { ...base, ...overrides }
  const params = new URLSearchParams()

  if (merged.q?.trim()) params.set('q', merged.q.trim())
  if (merged.voicing) params.set('voicing', merged.voicing)
  if (merged.accompaniment) params.set('accompaniment', merged.accompaniment)
  if (merged.language) params.set('language', merged.language)
  if (merged.genre) params.set('genre', merged.genre)
  if (merged.period) params.set('period', merged.period)
  if (merged.difficulty) params.set('difficulty', merged.difficulty)
  if (merged.duration) params.set('duration', merged.duration)
  if (merged.sort && merged.sort !== 'rating') params.set('sort', merged.sort)
  if (merged.perPage && merged.perPage !== 25) params.set('perPage', String(merged.perPage))
  if (merged.page && merged.page > 1) params.set('page', String(merged.page))

  const qs = params.toString()
  return qs ? `/catalog?${qs}` : '/catalog'
}

export function countActiveCatalogFilters(filters: CatalogFilters): number {
  let count = 0
  if (filters.q?.trim()) count += 1
  if (filters.voicing) count += 1
  if (filters.accompaniment) count += 1
  if (filters.language) count += 1
  if (filters.genre) count += 1
  if (filters.period) count += 1
  if (filters.difficulty) count += 1
  if (filters.duration) count += 1
  return count
}
