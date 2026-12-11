import type { Payload, PayloadRequest } from 'payload'
import type { AccompanimentValue, VoicingValue } from './constants'

export function extractId(rel: unknown): number | string | null {
  if (typeof rel === 'number' || typeof rel === 'string') return rel
  if (rel && typeof rel === 'object' && 'id' in rel) {
    const id = (rel as { id?: number | string }).id
    return id ?? null
  }
  return null
}

export async function recomputeCompositionArrangementRollups(
  payload: Payload,
  compositionId: number | string,
  req?: PayloadRequest,
): Promise<void> {
  const result = await payload.find({
    collection: 'arrangements',
    where: {
      composition: { equals: compositionId },
    },
    limit: 200,
    depth: 0,
    req,
  })

  const voicingSet = new Set<VoicingValue>()
  const accompanimentSet = new Set<AccompanimentValue>()
  let difficultyMin: number | null = null
  let difficultyMax: number | null = null

  for (const arr of result.docs) {
    if (arr.voicingCategory) {
      voicingSet.add(arr.voicingCategory as VoicingValue)
    }
    if (arr.accompaniment) {
      accompanimentSet.add(arr.accompaniment as AccompanimentValue)
    }
    if (typeof arr.difficulty === 'number' && arr.difficulty >= 1 && arr.difficulty <= 5) {
      difficultyMin = difficultyMin === null ? arr.difficulty : Math.min(difficultyMin, arr.difficulty)
      difficultyMax = difficultyMax === null ? arr.difficulty : Math.max(difficultyMax, arr.difficulty)
    }
  }

  const rollupReq = req
    ? ({ ...req, context: { ...(req.context ?? {}), skipRollup: true } } as PayloadRequest)
    : undefined

  await payload.update({
    collection: 'compositions',
    id: compositionId,
    data: {
      voicingSummary: Array.from(voicingSet),
      accompanimentSummary: Array.from(accompanimentSet),
      difficultyMin,
      difficultyMax,
    },
    context: { skipRollup: true },
    req: rollupReq,
  })
}

export async function recomputeCompositionRatingRollups(
  payload: Payload,
  compositionId: number | string,
  req?: PayloadRequest,
): Promise<void> {
  const result = await payload.find({
    collection: 'reviews',
    where: {
      and: [
        { composition: { equals: compositionId } },
        { status: { equals: 'published' } },
      ],
    },
    limit: 1000,
    depth: 0,
    req,
  })

  const ratingCount = result.docs.length
  let sum = 0
  let reviewCount = 0

  for (const rev of result.docs) {
    if (typeof rev.rating === 'number') {
      sum += rev.rating
    }
    if (typeof rev.body === 'string' && rev.body.trim().length > 0) {
      reviewCount += 1
    }
  }

  const ratingAverage = ratingCount > 0 ? Math.round((sum / ratingCount) * 100) / 100 : 0

  const rollupReq = req
    ? ({ ...req, context: { ...(req.context ?? {}), skipRollup: true } } as PayloadRequest)
    : undefined

  await payload.update({
    collection: 'compositions',
    id: compositionId,
    data: {
      ratingAverage,
      ratingCount,
      reviewCount,
    },
    context: { skipRollup: true },
    req: rollupReq,
  })
}
