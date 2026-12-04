import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ExternalLink } from 'lucide-react'
import { WorkCard } from '@/components/WorkCard'
import {
  ARRANGEMENT_CREDIT_ROLES,
  COMPOSITION_CREDIT_ROLES,
  VOICING_OPTIONS,
  labelFor,
} from '@/lib/constants'
import { getPayloadClient } from '@/lib/payload'
import type { Composition } from '@/payload-types'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'people',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  return { title: res.docs[0]?.name ?? 'Person Not Found' }
}

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayloadClient()

  const personRes = await payload.find({
    collection: 'people',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const person = personRes.docs[0]
  if (!person) notFound()

  const [compRes, arrRes] = await Promise.all([
    payload.find({
      collection: 'compositions',
      where: { 'credits.person': { equals: person.id } },
      sort: 'title',
      limit: 100,
      depth: 1,
    }),
    payload.find({
      collection: 'arrangements',
      where: { 'credits.person': { equals: person.id } },
      limit: 100,
      depth: 1,
    }),
  ])

  const composedWorks: Composition[] = []
  const textWorks: Array<{ work: Composition; roleLabel: string }> = []

  for (const work of compRes.docs) {
    const roles = (work.credits ?? [])
      .filter((c) => {
        const id = typeof c.person === 'object' && c.person ? c.person.id : c.person
        return id === person.id
      })
      .map((c) => c.role)

    if (roles.includes('composer')) {
      composedWorks.push(work)
    }
    for (const role of roles) {
      if (role !== 'composer') {
        textWorks.push({ work, roleLabel: labelFor(COMPOSITION_CREDIT_ROLES, role) })
      }
    }
  }

  const dates =
    person.birthYear || person.deathYear
      ? `${person.birthYear ?? '?'}–${person.deathYear ?? 'present'}`
      : null
  const altNames = (person.alternateNames ?? []).map((a) => a.name).filter(Boolean)

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <nav className="mb-4 text-xs text-stone-500">
        <Link href="/people" className="hover:text-amber-900 hover:underline">
          People
        </Link>
        <span className="mx-2">/</span>
        <span className="text-stone-800">{person.name}</span>
      </nav>

      <header className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              {person.name}
            </h1>
            <p className="mt-1 text-sm text-stone-500">
              {[person.nationality, dates].filter(Boolean).join(' · ')}
            </p>
            {altNames.length > 0 && (
              <p className="mt-1 text-xs text-stone-500">
                Alternate spellings: {altNames.join(' · ')}
              </p>
            )}
          </div>

          {person.provenance?.sourceUrl && (
            <a
              href={person.provenance.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-stone-50"
            >
              External biography
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        {person.bio && (
          <p className="mt-4 text-sm leading-relaxed text-stone-700 sm:text-base">{person.bio}</p>
        )}
      </header>

      {composedWorks.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-stone-900">
            Compositions ({composedWorks.length})
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {composedWorks.map((work) => (
              <WorkCard key={work.id} work={work} />
            ))}
          </div>
        </section>
      )}

      {textWorks.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-stone-900">
            Texts, Lyrics &amp; Translations ({textWorks.length})
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {textWorks.map(({ work, roleLabel }, idx) => (
              <div key={`${work.id}-${idx}`} className="space-y-1">
                <span className="text-xs font-semibold uppercase tracking-wide text-amber-900">
                  {roleLabel}
                </span>
                <WorkCard work={work} />
              </div>
            ))}
          </div>
        </section>
      )}

      {arrRes.docs.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold text-stone-900">
            Arrangements &amp; Editions ({arrRes.docs.length})
          </h2>
          <div className="mt-4 space-y-3">
            {arrRes.docs.map((arr) => {
              const parent =
                arr.composition && typeof arr.composition === 'object'
                  ? (arr.composition as Composition)
                  : null
              const role = (arr.credits ?? []).find((c) => {
                const id = typeof c.person === 'object' && c.person ? c.person.id : c.person
                return id === person.id
              })?.role

              return (
                <div
                  key={arr.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-amber-900/10 px-2 py-0.5 text-xs font-semibold text-amber-950">
                        {labelFor(VOICING_OPTIONS, arr.voicingCategory)}
                      </span>
                      {parent ? (
                        <Link
                          href={`/works/${parent.slug}`}
                          className="font-semibold text-stone-900 hover:text-amber-900 hover:underline"
                        >
                          {parent.title}
                        </Link>
                      ) : null}
                    </div>
                    <p className="mt-1 text-xs text-stone-600">
                      {arr.editionTitle} · Role: {labelFor(ARRANGEMENT_CREDIT_ROLES, role)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </main>
  )
}
