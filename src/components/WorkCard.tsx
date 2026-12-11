import Link from 'next/link'
import { Clock, MessageSquare } from 'lucide-react'
import {
  ACCOMPANIMENT_OPTIONS,
  PERIOD_OPTIONS,
  VOICING_OPTIONS,
  formatDuration,
  labelFor,
} from '@/lib/constants'
import type { Composition, Genre, Language, Person } from '@/payload-types'
import { RatingHearts } from './RatingHearts'

export function WorkCard({ work }: { work: Composition }) {
  const composers = (work.credits ?? [])
    .filter((c) => c.role === 'composer' && c.person && typeof c.person === 'object')
    .map((c) => c.person as Person)

  const languages = (work.languages ?? []).filter(
    (l): l is Language => typeof l === 'object' && l !== null,
  )
  const genres = (work.genres ?? []).filter(
    (g): g is Genre => typeof g === 'object' && g !== null,
  )

  const difficultyLabel =
    work.difficultyMin && work.difficultyMax
      ? work.difficultyMin === work.difficultyMax
        ? `Diff ${work.difficultyMin}/5`
        : `Diff ${work.difficultyMin}–${work.difficultyMax}/5`
      : null

  return (
    <article className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 transition hover:border-amber-800/40 hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link
              href={`/works/${work.slug}`}
              className="text-lg font-semibold leading-snug text-stone-900 hover:text-amber-900"
            >
              {work.title}
            </Link>
            {composers.length > 0 && (
              <p className="mt-1 text-sm text-stone-600">
                {composers.map((person, idx) => (
                  <span key={person.id}>
                    {idx > 0 && ', '}
                    <Link
                      href={`/people/${person.slug}`}
                      className="font-medium text-stone-700 hover:text-amber-900 hover:underline"
                    >
                      {person.name}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </div>

          <div className="shrink-0 text-right">
            <RatingHearts rating={work.ratingAverage} count={work.ratingCount} />
          </div>
        </div>

        {work.summary && (
          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-stone-600">
            {work.summary}
          </p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-stone-100 pt-3">
        {(work.voicingSummary ?? []).map((v) => (
          <span
            key={v}
            className="rounded-md bg-amber-900/10 px-2 py-0.5 text-xs font-semibold text-amber-950"
          >
            {labelFor(VOICING_OPTIONS, v)}
          </span>
        ))}
        {(work.accompanimentSummary ?? []).map((a) => (
          <span
            key={a}
            className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700"
          >
            {labelFor(ACCOMPANIMENT_OPTIONS, a)}
          </span>
        ))}
        {difficultyLabel && (
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-700">
            {difficultyLabel}
          </span>
        )}
        {work.period && work.period !== 'unknown' && (
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
            {labelFor(PERIOD_OPTIONS, work.period)}
          </span>
        )}
        {languages.slice(0, 2).map((lang) => (
          <span key={lang.id} className="rounded-md border border-stone-200 px-2 py-0.5 text-xs text-stone-600">
            {lang.name}
          </span>
        ))}
        {genres.slice(0, 1).map((g) => (
          <span key={g.id} className="rounded-md border border-stone-200 px-2 py-0.5 text-xs text-stone-600">
            {g.name}
          </span>
        ))}

        <div className="ml-auto flex items-center gap-3 text-xs text-stone-500">
          {work.durationSeconds ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatDuration(work.durationSeconds)}
            </span>
          ) : null}
          {(work.reviewCount ?? 0) > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" />
              {work.reviewCount}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
