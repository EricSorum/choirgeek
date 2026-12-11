import type { Sort, Where } from 'payload'
import type { Composition, Person } from '@/payload-types'
import { DURATION_BUCKETS, PERIOD_OPTIONS } from './constants'
import type { CatalogFilters } from './catalog-url'
import { getPayloadClient } from './payload'

export type { CatalogFilters }

function primaryComposerKey(work: Composition): string {
  const credits = work.credits ?? []
  const composerCredit =
    credits.find((c) => c.role === 'composer' && c.person && typeof c.person === 'object') ??
    credits.find((c) => c.person && typeof c.person === 'object')
  if (!composerCredit || typeof composerCredit.person !== 'object' || !composerCredit.person) {
    return '\uffff'
  }
  const person = composerCredit.person as Person
  return (person.sortName || person.name || '\uffff').toLowerCase()
}

export async function queryCatalog(filters: CatalogFilters) {
  const payload = await getPayloadClient()
  const conditions: Where[] = []

  if (filters.q && filters.q.trim()) {
    const tokens = filters.q
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 5)
    for (const token of tokens) {
      conditions.push({
        searchText: { contains: token },
      })
    }
  }

  if (filters.voicing) {
    conditions.push({
      voicingSummary: { in: [filters.voicing] },
    })
  }

  if (filters.accompaniment) {
    conditions.push({
      accompanimentSummary: { in: [filters.accompaniment] },
    })
  }

  if (filters.period) {
    conditions.push({
      period: { equals: filters.period },
    })
  }

  if (filters.difficulty) {
    const diff = Number.parseInt(filters.difficulty, 10)
    if (Number.isFinite(diff) && diff >= 1 && diff <= 5) {
      conditions.push({ difficultyMin: { less_than_equal: diff } })
      conditions.push({ difficultyMax: { greater_than_equal: diff } })
    }
  }

  if (filters.duration) {
    const bucket = DURATION_BUCKETS.find((b) => b.value === filters.duration)
    if (bucket) {
      if ('minSeconds' in bucket && bucket.minSeconds !== undefined) {
        conditions.push({ durationSeconds: { greater_than_equal: bucket.minSeconds } })
      }
      if ('maxSeconds' in bucket && bucket.maxSeconds !== undefined) {
        conditions.push({ durationSeconds: { less_than_equal: bucket.maxSeconds } })
      }
    }
  }

  if (filters.language) {
    const langRes = await payload.find({
      collection: 'languages',
      where: { slug: { equals: filters.language } },
      limit: 1,
      depth: 0,
    })
    if (langRes.docs[0]) {
      conditions.push({ languages: { in: [langRes.docs[0].id] } })
    } else {
      conditions.push({ id: { equals: -1 } })
    }
  }

  if (filters.genre) {
    const genreRes = await payload.find({
      collection: 'genres',
      where: { slug: { equals: filters.genre } },
      limit: 1,
      depth: 0,
    })
    if (genreRes.docs[0]) {
      conditions.push({ genres: { in: [genreRes.docs[0].id] } })
    } else {
      conditions.push({ id: { equals: -1 } })
    }
  }

  const limit = filters.perPage === 50 ? 50 : 25
  const page = Math.max(1, filters.page ?? 1)
  const where: Where = conditions.length > 0 ? { and: conditions } : {}

  if (
    filters.sort === 'composer' ||
    filters.sort === '-composer' ||
    filters.sort === 'period' ||
    filters.sort === '-period'
  ) {
    const allRes = await payload.find({
      collection: 'compositions',
      where,
      limit: 2000,
      depth: 1,
    })

    const periodOrder = new Map<string, number>(
      PERIOD_OPTIONS.map((p, idx) => [p.value, idx]),
    )

    const sorted = [...allRes.docs].sort((a, b) => {
      if (filters.sort === 'period' || filters.sort === '-period') {
        const dir = filters.sort === '-period' ? -1 : 1
        const pa = periodOrder.get(a.period ?? 'unknown') ?? 99
        const pb = periodOrder.get(b.period ?? 'unknown') ?? 99
        if (pa !== pb) return (pa - pb) * dir
        return a.title.localeCompare(b.title)
      }

      const dir = filters.sort === '-composer' ? -1 : 1
      const ca = primaryComposerKey(a)
      const cb = primaryComposerKey(b)
      if (ca !== cb) return ca.localeCompare(cb) * dir
      return a.title.localeCompare(b.title)
    })
    const totalDocs = sorted.length
    const totalPages = Math.max(1, Math.ceil(totalDocs / limit))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * limit
    const docs = sorted.slice(start, start + limit)

    return {
      docs,
      totalDocs,
      limit,
      totalPages,
      page: safePage,
      pagingCounter: totalDocs === 0 ? 0 : start + 1,
      hasPrevPage: safePage > 1,
      hasNextPage: safePage < totalPages,
      prevPage: safePage > 1 ? safePage - 1 : null,
      nextPage: safePage < totalPages ? safePage + 1 : null,
    }
  }

  const sortMap: Record<string, Sort> = {
    rating: ['-ratingAverage', '-ratingCount', 'title'],
    reviews: ['-ratingCount', '-reviewCount', 'title'],
    title: ['title', 'id'],
    '-title': ['-title', 'id'],
    duration: ['durationSeconds', 'title'],
    '-duration': ['-durationSeconds', 'title'],
    recent: ['-createdAt', 'title'],
  }
  const sort = sortMap[filters.sort ?? ''] ?? ['-ratingAverage', '-ratingCount', 'title']

  return payload.find({
    collection: 'compositions',
    where,
    sort,
    page,
    limit,
    depth: 1,
  })
}

export async function getCatalogFacets() {
  const payload = await getPayloadClient()
  const [languages, genres] = await Promise.all([
    payload.find({ collection: 'languages', sort: 'name', limit: 100, depth: 0 }),
    payload.find({ collection: 'genres', sort: 'name', limit: 100, depth: 0 }),
  ])
  return {
    languages: languages.docs,
    genres: genres.docs,
  }
}
