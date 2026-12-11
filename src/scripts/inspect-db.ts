import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../payload.config'

function getTargetSummary() {
  const raw =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.POSTGRES_URL ||
    ''
  if (!raw) return { kind: 'UNCONFIGURED', host: 'none', db: 'none' }
  try {
    const u = new URL(raw)
    const isLocal = u.hostname === '127.0.0.1' || u.hostname === 'localhost'
    return {
      kind: isLocal ? 'LOCAL' : 'REMOTE_HOSTED',
      host: u.hostname,
      port: u.port || '5432',
      db: u.pathname.replace(/^\//, '') || 'postgres',
    }
  } catch {
    return { kind: 'UNKNOWN', host: 'unparseable', db: 'unknown' }
  }
}

async function main() {
  const target = getTargetSummary()
  const payload = await getPayload({ config })

  const collections = [
    'users',
    'people',
    'compositions',
    'arrangements',
    'languages',
    'genres',
    'reviews',
    'collection-items',
  ] as const

  const counts: Record<string, number> = {}
  for (const col of collections) {
    const res = await payload.count({ collection: col, overrideAccess: true })
    counts[col] = res.totalDocs
  }

  const comps = await payload.find({
    collection: 'compositions',
    limit: 2000,
    depth: 0,
    overrideAccess: true,
  })
  const people = await payload.find({
    collection: 'people',
    limit: 2000,
    depth: 0,
    overrideAccess: true,
  })

  const findDups = (items: string[]) =>
    items.filter((v, i, arr) => v && arr.indexOf(v) !== i)

  const dupCompSlugs = findDups(comps.docs.map((d) => d.slug))
  const dupCompExtIds = findDups(
    comps.docs.map((d) => d.provenance?.sourceExternalId ?? '').filter(Boolean),
  )
  const dupPeopleSlugs = findDups(people.docs.map((d) => d.slug))

  const missingComposerComps = comps.docs.filter(
    (d) => !Array.isArray(d.credits) || d.credits.length === 0,
  ).length
  const missingExternalIdComps = comps.docs.filter(
    (d) => !d.provenance?.sourceExternalId,
  ).length
  const missingLanguageComps = comps.docs.filter(
    (d) => !Array.isArray(d.languages) || d.languages.length === 0,
  ).length
  const missingGenreComps = comps.docs.filter(
    (d) => !Array.isArray(d.genres) || d.genres.length === 0,
  ).length
  const missingSearchTextComps = comps.docs.filter(
    (d) => !d.searchText || !d.searchText.trim(),
  ).length

  console.log(
    JSON.stringify(
      {
        target,
        counts,
        integrity: {
          dupCompSlugs,
          dupCompExtIds,
          dupPeopleSlugs,
          missingComposerComps,
          missingExternalIdComps,
          missingLanguageComps,
          missingGenreComps,
          missingSearchTextComps,
        },
        sampleCompositions: comps.docs.slice(0, 5).map((d) => ({
          id: d.id,
          externalId: d.provenance?.sourceExternalId,
          slug: d.slug,
          title: d.title,
          searchText: d.searchText,
          source: d.provenance?.sourceName,
          confidence: d.provenance?.confidenceStatus,
        })),
      },
      null,
      2,
    ),
  )
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
