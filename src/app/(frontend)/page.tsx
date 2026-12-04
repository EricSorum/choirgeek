import Link from 'next/link'
import { ArrowRight, BookOpen, Search, Star, Users } from 'lucide-react'
import { RatingStars } from '@/components/RatingStars'
import { WorkCard } from '@/components/WorkCard'
import { PERSPECTIVE_OPTIONS, labelFor } from '@/lib/constants'
import { getPayloadClient } from '@/lib/payload'
import type { Composition, User } from '@/payload-types'

export const dynamic = 'force-dynamic'

const QUICK_FILTERS = [
  { label: 'SATB A Cappella', href: '/catalog?voicing=satb&accompaniment=a_cappella' },
  { label: 'Treble (SSA / SSAA)', href: '/catalog?voicing=ssa' },
  { label: 'Tenor-Bass (TTBB)', href: '/catalog?voicing=ttbb' },
  { label: 'Double Choir', href: '/catalog?voicing=double_choir' },
  { label: 'Easy / Developing (1–2)', href: '/catalog?difficulty=2' },
  { label: 'Renaissance Motets', href: '/catalog?period=renaissance' },
]

export default async function HomePage() {
  const payload = await getPayloadClient()

  const [worksCount, arrCount, peopleCount, topWorksRes, recentReviewsRes] = await Promise.all([
    payload.count({ collection: 'compositions' }),
    payload.count({ collection: 'arrangements' }),
    payload.count({ collection: 'people' }),
    payload.find({
      collection: 'compositions',
      sort: '-ratingAverage',
      limit: 6,
      depth: 1,
    }),
    payload.find({
      collection: 'reviews',
      where: { status: { equals: 'published' } },
      sort: '-createdAt',
      limit: 4,
      depth: 1,
    }),
  ])

  return (
    <main>
      <section className="border-b border-stone-200 bg-gradient-to-b from-amber-50/70 to-[#faf8f5]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-18">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-900/20 bg-amber-900/10 px-3 py-1 text-xs font-semibold text-amber-950">
              Community Choral Repertoire Prototype
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl">
              Find the right choral work—and hear how it really sings.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-stone-600 sm:text-lg">
              Explore works separated cleanly from their individual voicings and editions. Read
              perspectives from conductors, singers, and listeners, and track pieces for your next
              program or personal playlist.
            </p>

            <form action="/catalog" method="get" className="mt-7 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  name="q"
                  placeholder="Search by title, composer, lyricist, or incipit…"
                  className="w-full rounded-xl border border-stone-300 bg-white py-3 pl-10 pr-4 text-sm text-stone-900 shadow-xs placeholder:text-stone-400 focus:border-amber-800 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-amber-900 px-6 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
              >
                Search Catalog
              </button>
            </form>

            <div className="mt-5 flex flex-wrap gap-2">
              {QUICK_FILTERS.map((chip) => (
                <Link
                  key={chip.href}
                  href={chip.href}
                  className="rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-medium text-stone-700 transition hover:border-amber-800 hover:text-amber-900"
                >
                  {chip.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 border-t border-stone-200/80 pt-6 sm:max-w-xl">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <BookOpen className="h-3.5 w-3.5 text-amber-900" />
                Compositions
              </div>
              <p className="mt-1 text-2xl font-bold text-stone-900">{worksCount.totalDocs}</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Star className="h-3.5 w-3.5 text-amber-900" />
                Voicings &amp; Editions
              </div>
              <p className="mt-1 text-2xl font-bold text-stone-900">{arrCount.totalDocs}</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <Users className="h-3.5 w-3.5 text-amber-900" />
                People
              </div>
              <p className="mt-1 text-2xl font-bold text-stone-900">{peopleCount.totalDocs}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-stone-900">Featured &amp; Top-Rated Works</h2>
            <p className="text-sm text-stone-600">
              Explore canonical works with linked arrangements and community notes.
            </p>
          </div>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-1 text-sm font-semibold text-amber-900 hover:underline"
          >
            View full catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {topWorksRes.docs.map((work) => (
            <WorkCard key={work.id} work={work} />
          ))}
        </div>
      </section>

      {recentReviewsRes.docs.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
          <h2 className="text-xl font-bold text-stone-900">Recent Community Notes</h2>
          <p className="text-sm text-stone-600">
            Perspectives from conductors, singers, and listeners across the catalog.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {recentReviewsRes.docs.map((rev) => {
              const comp =
                rev.composition && typeof rev.composition === 'object'
                  ? (rev.composition as Composition)
                  : null
              const reviewer =
                rev.user && typeof rev.user === 'object' ? (rev.user as User) : null

              return (
                <article
                  key={rev.id}
                  className="rounded-xl border border-stone-200 bg-white p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {comp ? (
                        <Link
                          href={`/works/${comp.slug}`}
                          className="font-semibold text-stone-900 hover:text-amber-900"
                        >
                          {comp.title}
                        </Link>
                      ) : null}
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                        {reviewer && (
                          <Link
                            href={`/u/${reviewer.username}`}
                            className="font-medium text-stone-700 hover:underline"
                          >
                            {reviewer.displayName}
                          </Link>
                        )}
                        <span className="rounded bg-stone-100 px-2 py-0.5 font-medium text-stone-700">
                          {labelFor(PERSPECTIVE_OPTIONS, rev.perspective)}
                        </span>
                      </div>
                    </div>
                    <RatingStars rating={rev.rating} />
                  </div>
                  {rev.title && (
                    <p className="mt-3 text-sm font-semibold text-stone-800">{rev.title}</p>
                  )}
                  {rev.body && (
                    <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-stone-600">
                      {rev.body}
                    </p>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}
