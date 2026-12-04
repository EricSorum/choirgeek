import type { Where } from 'payload'
import { DURATION_BUCKETS } from './constants'
import { getPayloadClient } from './payload'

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

  const sortMap: Record<string, string> = {
    rating: '-ratingAverage',
    reviews: '-ratingCount',
    title: 'title',
    recent: '-createdAt',
  }
  const sort = sortMap[filters.sort ?? ''] ?? '-ratingAverage'
  const page = Math.max(1, filters.page ?? 1)

  const where: Where = conditions.length > 0 ? { and: conditions } : {}

  return payload.find({
    collection: 'compositions',
    where,
    sort,
    page,
    limit: 20,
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
