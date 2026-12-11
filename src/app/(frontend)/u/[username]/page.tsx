import Link from 'next/link'
import { notFound } from 'next/navigation'
import { MapPin } from 'lucide-react'
import { RatingHearts } from '@/components/RatingHearts'
import { getCurrentUser } from '@/lib/auth'
import { PERSPECTIVE_OPTIONS, SHELF_OPTIONS, labelFor } from '@/lib/constants'
import { getPayloadClient } from '@/lib/payload'
import type { Composition, Person } from '@/payload-types'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'users',
    where: { username: { equals: username } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    select: { displayName: true, username: true },
  })
  const profile = res.docs[0]
  return { title: profile ? `${profile.displayName} (@${profile.username})` : 'Profile Not Found' }
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const payload = await getPayloadClient()
  const currentUser = await getCurrentUser()

  const userRes = await payload.find({
    collection: 'users',
    where: { username: { equals: username } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    select: {
      id: true,
      username: true,
      displayName: true,
      musicalPerspectives: true,
      bio: true,
      location: true,
    },
  })
  const profile = userRes.docs[0]
  if (!profile) notFound()

  const isOwnProfile = currentUser?.id === profile.id

  const [collectionRes, reviewsRes] = await Promise.all([
    payload.find({
      collection: 'collection-items',
      where: { user: { equals: profile.id } },
      sort: '-updatedAt',
      limit: 200,
      depth: 2,
    }),
    payload.find({
      collection: 'reviews',
      where: {
        and: [
          { user: { equals: profile.id } },
          { status: { equals: 'published' } },
        ],
      },
      sort: '-createdAt',
      limit: 100,
      depth: 1,
    }),
  ])

  const itemsByShelf = SHELF_OPTIONS.map((shelf) => ({
    ...shelf,
    items: collectionRes.docs.filter((item) => (item.shelves ?? []).includes(shelf.value)),
  }))

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              {profile.displayName}
            </h1>
            <p className="mt-1 text-sm text-stone-500">@{profile.username}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {(profile.musicalPerspectives ?? []).map((p) => (
                <span
                  key={p}
                  className="rounded-full bg-amber-900/10 px-3 py-0.5 text-xs font-semibold text-amber-950"
                >
                  {labelFor(PERSPECTIVE_OPTIONS, p)}
                </span>
              ))}
              {profile.location && (
                <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {profile.location}
                </span>
              )}
            </div>
          </div>

          {isOwnProfile && (
            <Link
              href="/account"
              className="rounded-lg border border-stone-200 px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Edit Profile
            </Link>
          )}
        </div>

        {profile.bio && (
          <p className="mt-4 text-sm leading-relaxed text-stone-700">{profile.bio}</p>
        )}
      </header>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-stone-900">Personal Repertoire Lists</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          {itemsByShelf.map((shelf) => (
            <div
              key={shelf.value}
              className="rounded-xl border border-stone-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-stone-800">
                  {shelf.label}
                </h3>
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
                  {shelf.items.length}
                </span>
              </div>

              {shelf.items.length === 0 ? (
                <p className="mt-3 text-xs text-stone-500">No works saved in this list yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-stone-100">
                  {shelf.items.map((item) => {
                    const comp =
                      item.composition && typeof item.composition === 'object'
                        ? (item.composition as Composition)
                        : null
                    if (!comp) return null
                    const composer = (comp.credits ?? []).find(
                      (c) => c.role === 'composer' && c.person && typeof c.person === 'object',
                    )?.person as Person | undefined

                    return (
                      <li key={`${shelf.value}-${item.id}`} className="py-2.5">
                        <Link
                          href={`/works/${comp.slug}`}
                          className="text-sm font-semibold text-stone-900 hover:text-amber-900"
                        >
                          {comp.title}
                        </Link>
                        {composer && (
                          <p className="text-xs text-stone-500">{composer.name}</p>
                        )}
                        {item.notes && (
                          <p className="mt-1 text-xs italic text-stone-600">“{item.notes}”</p>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold text-stone-900">
          Reviews &amp; Ratings ({reviewsRes.docs.length})
        </h2>
        {reviewsRes.docs.length === 0 ? (
          <p className="mt-4 rounded-xl border border-stone-200 bg-white p-6 text-sm text-stone-600">
            No published reviews yet.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {reviewsRes.docs.map((rev) => {
              const comp =
                rev.composition && typeof rev.composition === 'object'
                  ? (rev.composition as Composition)
                  : null
              return (
                <article
                  key={rev.id}
                  className="rounded-xl border border-stone-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      {comp && (
                        <Link
                          href={`/works/${comp.slug}`}
                          className="text-base font-semibold text-stone-900 hover:text-amber-900"
                        >
                          {comp.title}
                        </Link>
                      )}
                      <div className="mt-1 flex items-center gap-2">
                        <span className="rounded-full bg-amber-900/10 px-2.5 py-0.5 text-xs font-semibold text-amber-950">
                          {labelFor(PERSPECTIVE_OPTIONS, rev.perspective)}
                        </span>
                      </div>
                    </div>
                    <RatingHearts rating={rev.rating} />
                  </div>
                  {rev.title && (
                    <h3 className="mt-3 text-sm font-semibold text-stone-900">{rev.title}</h3>
                  )}
                  {rev.body && (
                    <p className="mt-1.5 text-sm leading-relaxed text-stone-700">{rev.body}</p>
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
