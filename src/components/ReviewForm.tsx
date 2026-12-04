'use client'

import Link from 'next/link'
import { useActionState, useState } from 'react'
import { Star, Trash2 } from 'lucide-react'
import {
  deleteReviewAction,
  submitReviewAction,
  type ActionState,
} from '@/app/(frontend)/actions'
import { DIFFICULTY_OPTIONS, PERSPECTIVE_OPTIONS, type PerspectiveValue } from '@/lib/constants'
import type { Arrangement, Review } from '@/payload-types'

export function ReviewForm({
  compositionId,
  workSlug,
  arrangements,
  existingReview,
  defaultPerspective,
  isLoggedIn,
}: {
  compositionId: number | string
  workSlug: string
  arrangements: Arrangement[]
  existingReview: Review | null
  defaultPerspective: PerspectiveValue
  isLoggedIn: boolean
}) {
  const [rating, setRating] = useState<number>(existingReview?.rating ?? 0)
  const [hoverRating, setHoverRating] = useState<number>(0)
  const [state, action, isPending] = useActionState<ActionState, FormData>(
    submitReviewAction,
    {},
  )

  if (!isLoggedIn) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <h3 className="text-base font-semibold text-stone-900">Share Your Experience</h3>
        <p className="mt-1 text-sm text-stone-600">
          Have you conducted, sung, or listened to this work? Sign in to rate it and help other musicians evaluate it.
        </p>
        <div className="mt-4 flex gap-3">
          <Link
            href={`/login?next=/works/${workSlug}`}
            className="rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
          >
            Sign in to Review
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-stone-200 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Create Account
          </Link>
        </div>
      </div>
    )
  }

  const existingArrId =
    existingReview?.arrangement && typeof existingReview.arrangement === 'object'
      ? existingReview.arrangement.id
      : existingReview?.arrangement

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-stone-900">
          {existingReview ? 'Edit Your Review' : 'Rate & Review This Work'}
        </h3>
        {existingReview && (
          <form
            action={async () => {
              await deleteReviewAction(existingReview.id, workSlug)
            }}
          >
            <button
              type="submit"
              className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-red-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete review
            </button>
          </form>
        )}
      </div>

      <form action={action} className="mt-4 space-y-4">
        <input type="hidden" name="compositionId" value={compositionId} />
        <input type="hidden" name="workSlug" value={workSlug} />
        <input type="hidden" name="rating" value={rating} />

        <div>
          <span className="block text-xs font-medium text-stone-600">Your Rating *</span>
          <div className="mt-1.5 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => {
              const filled = (hoverRating || rating) >= n
              return (
                <button
                  key={n}
                  type="button"
                  onMouseEnter={() => setHoverRating(n)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(n)}
                  aria-label={`Rate ${n} stars`}
                  className="p-0.5 transition hover:scale-110"
                >
                  <Star
                    className={`h-6 w-6 ${
                      filled ? 'fill-amber-500 text-amber-500' : 'fill-stone-200 text-stone-200'
                    }`}
                  />
                </button>
              )
            })}
            {rating > 0 && (
              <span className="ml-2 text-xs font-medium text-stone-600">{rating} / 5</span>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="rev-perspective" className="block text-xs font-medium text-stone-600">
              Your Perspective *
            </label>
            <select
              id="rev-perspective"
              name="perspective"
              defaultValue={existingReview?.perspective ?? defaultPerspective}
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
            >
              {PERSPECTIVE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rev-arrangement" className="block text-xs font-medium text-stone-600">
              Arrangement / Edition (optional)
            </label>
            <select
              id="rev-arrangement"
              name="arrangementId"
              defaultValue={existingArrId ? String(existingArrId) : ''}
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
            >
              <option value="">Composition in general</option>
              {arrangements.map((arr) => (
                <option key={arr.id} value={String(arr.id)}>
                  {arr.editionTitle || arr.voicingCategory}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rev-difficulty" className="block text-xs font-medium text-stone-600">
              Perceived Difficulty (optional)
            </label>
            <select
              id="rev-difficulty"
              name="perceivedDifficulty"
              defaultValue={
                existingReview?.perceivedDifficulty
                  ? String(existingReview.perceivedDifficulty)
                  : ''
              }
              className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
            >
              <option value="">Not specified</option>
              {DIFFICULTY_OPTIONS.map((o) => (
                <option key={o.value} value={String(o.value)}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="rev-title" className="block text-xs font-medium text-stone-600">
            Headline (optional)
          </label>
          <input
            id="rev-title"
            name="title"
            type="text"
            defaultValue={existingReview?.title ?? ''}
            placeholder="e.g., Rewarding blend work for an intermediate SATB choir"
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-1.5 text-sm focus:border-amber-800 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="rev-body" className="block text-xs font-medium text-stone-600">
            Review / Rehearsal &amp; Listening Notes (optional)
          </label>
          <textarea
            id="rev-body"
            name="body"
            rows={3}
            defaultValue={existingReview?.body ?? ''}
            placeholder="Share vocal range demands, tuning challenges, programming fit, or what stood out to you…"
            className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="text-xs">
            {state.error && <span className="font-medium text-red-700">{state.error}</span>}
            {state.success && <span className="font-medium text-emerald-700">{state.success}</span>}
          </div>
          <button
            type="submit"
            disabled={isPending || rating === 0}
            className="rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-50"
          >
            {isPending ? 'Saving…' : existingReview ? 'Update Review' : 'Publish Review'}
          </button>
        </div>
      </form>
    </div>
  )
}
