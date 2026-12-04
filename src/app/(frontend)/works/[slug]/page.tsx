import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink, ShieldCheck } from 'lucide-react'
import { RatingStars } from '@/components/RatingStars'
import { ReviewForm } from '@/components/ReviewForm'
import { ShelfSelector } from '@/components/ShelfSelector'
import { getCurrentUser } from '@/lib/auth'
import {
  ACCOMPANIMENT_OPTIONS,
  ARRANGEMENT_CREDIT_ROLES,
  COMPOSITION_CREDIT_ROLES,
  CONFIDENCE_OPTIONS,
  PERIOD_OPTIONS,
  PERSPECTIVE_OPTIONS,
  SCORE_ACCESS_OPTIONS,
  VOICING_OPTIONS,
  formatDuration,
  labelFor,
  type PerspectiveValue,
  type ShelfValue,
} from '@/lib/constants'
import { getPayloadClient } from '@/lib/payload'
import type { Arrangement, Genre, Language, Person, Review, User } from '@/payload-types'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'compositions',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const work = res.docs[0]
  return { title: work ? work.title : 'Composition Not Found' }
}

export default async function WorkDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { slug } = await params
  const sp = await searchParams
  const perspectiveFilter = typeof sp.perspective === 'string' ? sp.perspective : ''

  const payload = await getPayloadClient()
  const currentUser = await getCurrentUser()

  const compRes = await payload.find({
    collection: 'compositions',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 2,
  })
  const work = compRes.docs[0]
  if (!work) notFound()

  const [arrangementsRes, reviewsRes, userCollectionRes] = await Promise.all([
    payload.find({
      collection: 'arrangements',
      where: { composition: { equals: work.id } },
      sort: 'difficulty',
      limit: 100,
      depth: 1,
    }),
    payload.find({
      collection: 'reviews',
      where: {
        and: [
          { composition: { equals: work.id } },
          { status: { equals: 'published' } },
        ],
      },
      sort: '-createdAt',
      limit: 200,
      depth: 1,
    }),
    currentUser
      ? payload.find({
          collection: 'collection-items',
          where: {
            and: [
              { user: { equals: currentUser.id } },
              { composition: { equals: work.id } },
            ],
          },
          limit: 1,
          depth: 0,
          user: currentUser,
          overrideAccess: false,
        })
      : Promise.resolve(null),
  ])

  const arrangements = arrangementsRes.docs
  const allReviews = reviewsRes.docs
  const filteredReviews = perspectiveFilter
    ? allReviews.filter((r) => r.perspective === perspectiveFilter)
    : allReviews

  const existingUserReview = currentUser
    ? (allReviews.find((r) => {
        const uId = typeof r.user === 'object' && r.user ? r.user.id : r.user
        return uId === currentUser.id
      }) ?? null)
    : null

  const userCollectionItem = userCollectionRes?.docs[0] ?? null
  const initialShelves = (userCollectionItem?.shelves ?? []) as ShelfValue[]
  const initialNotes = userCollectionItem?.notes ?? ''

  const languages = (work.languages ?? []).filter(
    (l): l is Language => typeof l === 'object' && l !== null,
  )
  const genres = (work.genres ?? []).filter(
    (g): g is Genre => typeof g === 'object' && g !== null,
  )
  const altTitles = (work.alternateTitles ?? []).map((a) => a.title).filter(Boolean)

  const defaultPerspective: PerspectiveValue =
    (currentUser?.musicalPerspectives?.[0] as PerspectiveValue | undefined) ?? 'singer'

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-xs text-stone-500">
        <Link href="/catalog" className="hover:text-amber-900 hover:underline">
          Catalog
        </Link>
        <span className="mx-2">/</span>
        <span className="text-stone-800">{work.title}</span>
      </nav>

      <header className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              {work.title}
            </h1>
            {altTitles.length > 0 && (
              <p className="mt-1 text-sm text-stone-500">
                Also known as: {altTitles.join(' · ')}
              </p>
            )}

            {(work.credits ?? []).length > 0 && (
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                {(work.credits ?? []).map((credit, idx) => {
                  const person =
                    credit.person && typeof credit.person === 'object'
                      ? (credit.person as Person)
                      : null
                  if (!person) return null
                  return (
                    <div key={`${person.id}-${credit.role}-${idx}`} className="flex items-center gap-1.5">
                      <dt className="text-xs font-medium uppercase tracking-wide text-stone-400">
                        {labelFor(COMPOSITION_CREDIT_ROLES, credit.role)}:
                      </dt>
                      <dd>
                        <Link
                          href={`/people/${person.slug}`}
                          className="font-semibold text-amber-950 hover:text-amber-800 hover:underline"
                        >
                          {person.name}
                        </Link>
                        {credit.attributionNote && (
                          <span className="ml-1 text-xs text-stone-500">
                            ({credit.attributionNote})
                          </span>
                        )}
                      </dd>
                    </div>
                  )
                })}
              </dl>
            )}
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-right">
            <RatingStars rating={work.ratingAverage} count={work.ratingCount} size="md" />
            <p className="mt-1 text-xs text-stone-500">
              {work.reviewCount ?? 0} written {(work.reviewCount ?? 0) === 1 ? 'review' : 'reviews'}
            </p>
          </div>
        </div>

        {work.summary && (
          <p className="mt-5 text-sm leading-relaxed text-stone-700 sm:text-base">{work.summary}</p>
        )}

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-stone-100 pt-5 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs font-medium text-stone-400">Period / Year</dt>
            <dd className="mt-0.5 font-medium text-stone-800">
              {labelFor(PERIOD_OPTIONS, work.period)}
              {work.compositionYearDisplay ? ` (${work.compositionYearDisplay})` : ''}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-400">Language</dt>
            <dd className="mt-0.5 font-medium text-stone-800">
              {languages.length > 0 ? languages.map((l) => l.name).join(', ') : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-400">Genre</dt>
            <dd className="mt-0.5 font-medium text-stone-800">
              {genres.length > 0 ? genres.map((g) => g.name).join(', ') : '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-stone-400">Typical Duration</dt>
            <dd className="mt-0.5 font-medium text-stone-800">
              {formatDuration(work.durationSeconds)}
            </dd>
          </div>
        </dl>

        {(work.textIncipit || work.textSource || work.provenance?.sourceUrl) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-xs text-stone-500">
            <div className="space-y-1">
              {work.textIncipit && (
                <p>
                  <span className="font-semibold text-stone-600">Incipit:</span> “{work.textIncipit}”
                </p>
              )}
              {work.textSource && (
                <p>
                  <span className="font-semibold text-stone-600">Text source:</span> {work.textSource}
                </p>
              )}
            </div>
            <div className="flex items-center gap-3">
              {work.provenance?.confidenceStatus && (
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 font-medium text-stone-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                  {labelFor(CONFIDENCE_OPTIONS, work.provenance.confidenceStatus)}
                </span>
              )}
              {work.provenance?.sourceUrl && (
                <a
                  href={work.provenance.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-amber-900 hover:underline"
                >
                  Source record
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}
      </header>

      <section className="mt-6">
        <ShelfSelector
          compositionId={work.id}
          workSlug={work.slug}
          initialShelves={initialShelves}
          initialNotes={initialNotes}
          isLoggedIn={Boolean(currentUser)}
        />
      </section>

      <section className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-stone-900">
              Arrangements &amp; Editions ({arrangements.length})
            </h2>
            <p className="text-sm text-stone-600">
              Voicings, instrumentation, difficulty levels, and legitimate score links.
            </p>
          </div>
        </div>

        {arrangements.length === 0 ? (
          <p className="mt-4 rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
            No arrangements or editions have been cataloged for this work yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {arrangements.map((arr) => {
              const arrCredits = (arr.credits ?? []).filter(
                (c) => c.person && typeof c.person === 'object',
              )
              return (
                <div
                  key={arr.id}
                  className="rounded-xl border border-stone-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-amber-900 px-2 py-0.5 text-xs font-bold text-white">
                          {labelFor(VOICING_OPTIONS, arr.voicingCategory)}
                        </span>
                        <h3 className="text-base font-semibold text-stone-900">
                          {arr.editionTitle || labelFor(VOICING_OPTIONS, arr.voicingCategory)}
                        </h3>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-600">
                        {arr.vocalForces && <span>Forces: {arr.vocalForces}</span>}
                        <span>
                          Accompaniment: {labelFor(ACCOMPANIMENT_OPTIONS, arr.accompaniment)}
                        </span>
                        {arr.instrumentationDetail && <span>({arr.instrumentationDetail})</span>}
                        {arr.publisher && (
                          <span>
                            Publisher: {arr.publisher}
                            {arr.publicationYear ? ` (${arr.publicationYear})` : ''}
                          </span>
                        )}
                      </div>

                      {arrCredits.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-stone-600">
                          {arrCredits.map((c, idx) => {
                            const person = c.person as Person
                            return (
                              <span key={`${person.id}-${idx}`}>
                                {labelFor(ARRANGEMENT_CREDIT_ROLES, c.role)}:{' '}
                                <Link
                                  href={`/people/${person.slug}`}
                                  className="font-medium text-amber-950 hover:underline"
                                >
                                  {person.name}
                                </Link>
                              </span>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      {typeof arr.difficulty === 'number' && (
                        <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-800">
                          Difficulty {arr.difficulty} / 5
                        </span>
                      )}
                    </div>
                  </div>

                  {(arr.scoreLinks ?? []).length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                      {(arr.scoreLinks ?? []).map((link, idx) => (
                        <a
                          key={`${link.url}-${idx}`}
                          href={link.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 transition hover:border-amber-800 hover:bg-white hover:text-amber-900"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>{link.label}</span>
                          <span className="text-[11px] text-stone-500">
                            · {labelFor(SCORE_ACCESS_OPTIONS, link.accessType)}
                          </span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className="mt-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-stone-900">
              Community Reviews ({allReviews.length})
            </h2>
            <p className="text-sm text-stone-600">
              Filter notes by musical perspective or add your own evaluation.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 text-xs">
            <Link
              href={`/works/${work.slug}`}
              className={`rounded-full px-3 py-1 font-medium ${
                !perspectiveFilter
                  ? 'bg-stone-900 text-white'
                  : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
              }`}
            >
              All ({allReviews.length})
            </Link>
            {PERSPECTIVE_OPTIONS.map((p) => {
              const count = allReviews.filter((r) => r.perspective === p.value).length
              return (
                <Link
                  key={p.value}
                  href={`/works/${work.slug}?perspective=${p.value}`}
                  className={`rounded-full px-3 py-1 font-medium ${
                    perspectiveFilter === p.value
                      ? 'bg-stone-900 text-white'
                      : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  {p.label} ({count})
                </Link>
              )
            })}
          </div>
        </div>

        <ReviewForm
          compositionId={work.id}
          workSlug={work.slug}
          arrangements={arrangements}
          existingReview={existingUserReview}
          defaultPerspective={defaultPerspective}
          isLoggedIn={Boolean(currentUser)}
        />

        {filteredReviews.length === 0 ? (
          <p className="rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
            No reviews match this view yet. Be the first to share your experience!
          </p>
        ) : (
          <div className="space-y-4">
            {filteredReviews.map((rev: Review) => {
              const reviewer =
                rev.user && typeof rev.user === 'object' ? (rev.user as User) : null
              const arr =
                rev.arrangement && typeof rev.arrangement === 'object'
                  ? (rev.arrangement as Arrangement)
                  : null
              return (
                <article
                  key={rev.id}
                  className="rounded-xl border border-stone-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        {reviewer ? (
                          <Link
                            href={`/u/${reviewer.username}`}
                            className="font-semibold text-stone-900 hover:text-amber-900 hover:underline"
                          >
                            {reviewer.displayName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-stone-900">Member</span>
                        )}
                        <span className="rounded-full bg-amber-900/10 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
                          {labelFor(PERSPECTIVE_OPTIONS, rev.perspective)}
                        </span>
                        {typeof rev.perceivedDifficulty === 'number' && (
                          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs text-stone-700">
                            Perceived Difficulty: {rev.perceivedDifficulty}/5
                          </span>
                        )}
                      </div>
                      {arr && (
                        <p className="mt-1 text-xs text-stone-500">
                          Reviewed edition: {arr.editionTitle || labelFor(VOICING_OPTIONS, arr.voicingCategory)}
                        </p>
                      )}
                    </div>
                    <RatingStars rating={rev.rating} />
                  </div>

                  {rev.title && (
                    <h3 className="mt-3 text-base font-semibold text-stone-900">{rev.title}</h3>
                  )}
                  {rev.body && (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-700">
                      {rev.body}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
