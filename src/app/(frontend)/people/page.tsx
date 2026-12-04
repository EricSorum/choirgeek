import Link from 'next/link'
import { Search } from 'lucide-react'
import { getPayloadClient } from '@/lib/payload'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Composers & People',
}

export default async function PeopleDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q.trim() : ''

  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'people',
    where: q ? { name: { contains: q } } : undefined,
    sort: 'sortName',
    limit: 120,
    depth: 0,
  })

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
            Composers, Arrangers &amp; Lyricists
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            {res.totalDocs} people in the catalog.
          </p>
        </div>

        <form action="/people" method="get" className="w-full sm:w-72">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Filter by name…"
              className="w-full rounded-lg border border-stone-200 bg-white py-1.5 pl-9 pr-3 text-sm focus:border-amber-800 focus:outline-none"
            />
          </div>
        </form>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {res.docs.map((person) => {
          const dates =
            person.birthYear || person.deathYear
              ? `${person.birthYear ?? '?'}–${person.deathYear ?? 'present'}`
              : null
          return (
            <Link
              key={person.id}
              href={`/people/${person.slug}`}
              className="rounded-xl border border-stone-200 bg-white p-4 transition hover:border-amber-800/40 hover:shadow-xs"
            >
              <h2 className="font-semibold text-stone-900">{person.name}</h2>
              <p className="mt-1 text-xs text-stone-500">
                {[person.nationality, dates].filter(Boolean).join(' · ') || 'Contributor'}
              </p>
            </Link>
          )
        })}
      </div>
    </main>
  )
}
