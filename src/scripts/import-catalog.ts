import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import { parse } from 'csv-parse/sync'
import { getPayload, type Payload } from 'payload'
import config from '../payload.config'
import {
  ACCOMPANIMENT_OPTIONS,
  CONFIDENCE_OPTIONS,
  PERIOD_OPTIONS,
  SCORE_ACCESS_OPTIONS,
  VOICING_OPTIONS,
  slugify,
} from '../lib/constants'

type CsvRow = Record<string, string>

function parseArgs(argv: string[]) {
  let dir = 'data/fixtures'
  let batch = ''
  let withDemoCommunity = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--dir' && argv[i + 1]) {
      dir = argv[i + 1]
      i += 1
    } else if (arg.startsWith('--dir=')) {
      dir = arg.slice('--dir='.length)
    } else if (arg === '--batch' && argv[i + 1]) {
      batch = argv[i + 1]
      i += 1
    } else if (arg.startsWith('--batch=')) {
      batch = arg.slice('--batch='.length)
    } else if (arg === '--with-demo-community') {
      withDemoCommunity = true
    }
  }

  return {
    dir: path.resolve(process.cwd(), dir),
    batch: batch || `import-${new Date().toISOString().slice(0, 10)}`,
    withDemoCommunity,
  }
}

async function readCsv(filePath: string): Promise<CsvRow[]> {
  try {
    const raw = await fs.readFile(filePath, 'utf8')
    return parse(raw, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    }) as CsvRow[]
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return []
    }
    throw err
  }
}

function splitPipe(val: string | undefined): string[] {
  if (!val) return []
  return val
    .split('|')
    .map((v) => v.trim())
    .filter(Boolean)
}

function toInt(val: string | undefined): number | undefined {
  if (!val || !val.trim()) return undefined
  const parsed = Number.parseInt(val.trim(), 10)
  return Number.isFinite(parsed) ? parsed : undefined
}

function enumOrDefault<T extends readonly { value: string | number }[]>(
  options: T,
  val: string | undefined,
  fallback: T[number]['value'],
): T[number]['value'] {
  if (!val) return fallback
  const match = options.find((o) => String(o.value) === val.trim())
  return match ? match.value : fallback
}

async function ensureTaxonomy(
  payload: Payload,
  collection: 'languages' | 'genres',
  name: string,
  cache: Map<string, number | string>,
): Promise<number | string> {
  const slug = slugify(name)
  const cached = cache.get(slug)
  if (cached !== undefined) return cached

  const existing = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })

  if (existing.docs.length > 0) {
    cache.set(slug, existing.docs[0].id)
    return existing.docs[0].id
  }

  const created = await payload.create({
    collection,
    data: {
      name: name.trim(),
      slug,
    },
  })
  cache.set(slug, created.id)
  return created.id
}

async function findByProvenanceOrSlug(
  payload: Payload,
  collection: 'people' | 'compositions' | 'arrangements',
  sourceName: string,
  sourceExternalId: string,
  slug: string,
) {
  if (sourceName && sourceExternalId) {
    const byProv = await payload.find({
      collection,
      where: {
        and: [
          { 'provenance.sourceName': { equals: sourceName } },
          { 'provenance.sourceExternalId': { equals: sourceExternalId } },
        ],
      },
      limit: 1,
      depth: 0,
    })
    if (byProv.docs.length > 0) return byProv.docs[0]
  }

  const bySlug = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  return bySlug.docs[0] ?? null
}

async function seedDemoCommunity(payload: Payload) {
  const demoUsers = [
    {
      email: 'director@choirgeek.local',
      username: 'sarah_conductor',
      displayName: 'Sarah Jenkins',
      password: 'Password123!',
      role: 'curator' as const,
      musicalPerspectives: ['conductor' as const, 'singer' as const],
      bio: 'Community choir director and church musician exploring sacred and contemporary repertoire.',
      location: 'Minneapolis, MN',
    },
    {
      email: 'singer@choirgeek.local',
      username: 'marcus_tenor',
      displayName: 'Marcus Vance',
      password: 'Password123!',
      role: 'member' as const,
      musicalPerspectives: ['singer' as const, 'listener' as const],
      bio: 'Tenor in a 32-voice chamber choir; lifelong Renaissance polyphony enthusiast.',
      location: 'Portland, OR',
    },
  ]

  const userIds: Record<string, number | string> = {}
  for (const u of demoUsers) {
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: u.email } },
      limit: 1,
      depth: 0,
    })
    if (existing.docs.length > 0) {
      await payload.update({
        collection: 'users',
        id: existing.docs[0].id,
        data: { username: u.username },
        overrideAccess: true,
      })
      userIds[u.username] = existing.docs[0].id
    } else {
      const created = await payload.create({
        collection: 'users',
        data: u,
        overrideAccess: true,
      })
      userIds[u.username] = created.id
    }
  }

  const sampleReviews = [
    {
      username: 'sarah_conductor',
      compSlug: 'ave-verum-corpus-mozart',
      rating: 5,
      perspective: 'conductor' as const,
      perceivedDifficulty: 2,
      title: 'A masterclass in phrasing and breath control',
      body: 'Accessible notes for an intermediate community choir, yet the harmonic modulation in measures 23-35 rewards meticulous tuning and legato line.',
    },
    {
      username: 'marcus_tenor',
      compSlug: 'sicut-cervus-palestrina',
      rating: 5,
      perspective: 'singer' as const,
      perceivedDifficulty: 3,
      title: 'Pure joy to sing in a resonant room',
      body: 'Every voice part gets soaring imitative entries. Keep vibrato minimal so the suspensions lock into place.',
    },
    {
      username: 'sarah_conductor',
      compSlug: 'bogoroditse-devo-rachmaninoff',
      rating: 5,
      perspective: 'conductor' as const,
      perceivedDifficulty: 4,
      title: 'Lush dynamic arc in under three minutes',
      body: 'Works wonderfully as an opening or encore piece. Sopranos need solid support on the sustained high A-flat climax.',
    },
  ]

  for (const rev of sampleReviews) {
    const userId = userIds[rev.username]
    if (!userId) continue
    const comp = await payload.find({
      collection: 'compositions',
      where: { slug: { equals: rev.compSlug } },
      limit: 1,
      depth: 0,
    })
    if (comp.docs.length === 0) continue

    const existing = await payload.find({
      collection: 'reviews',
      where: {
        and: [
          { user: { equals: userId } },
          { composition: { equals: comp.docs[0].id } },
        ],
      },
      limit: 1,
      depth: 0,
    })
    if (existing.docs.length === 0) {
      await payload.create({
        collection: 'reviews',
        data: {
          user: userId as number,
          composition: comp.docs[0].id,
          rating: rev.rating,
          perspective: rev.perspective,
          perceivedDifficulty: rev.perceivedDifficulty,
          title: rev.title,
          body: rev.body,
          status: 'published',
        },
        overrideAccess: true,
      })
    }
  }
}

async function main() {
  const { dir, batch, withDemoCommunity } = parseArgs(process.argv.slice(2))
  console.log(`Importing catalog CSVs from ${dir} (batch=${batch})...`)

  const [peopleRows, compositionRows, compPeopleRows, arrangementRows] = await Promise.all([
    readCsv(path.join(dir, 'people.csv')),
    readCsv(path.join(dir, 'compositions.csv')),
    readCsv(path.join(dir, 'composition_people.csv')),
    readCsv(path.join(dir, 'arrangements.csv')),
  ])

  const payload = await getPayload({ config })
  const languageCache = new Map<string, number | string>()
  const genreCache = new Map<string, number | string>()

  const personIdMap = new Map<string, number | string>()
  let peopleCreated = 0
  let peopleUpdated = 0

  for (const row of peopleRows) {
    const sourceName = row.source_name || 'csv'
    const externalId = row.external_id
    const slug = row.slug ? slugify(row.slug) : slugify(row.name)
    const existing = await findByProvenanceOrSlug(payload, 'people', sourceName, externalId, slug)

    const data = {
      name: row.name,
      sortName: row.sort_name || undefined,
      slug: existing?.slug || slug,
      alternateNames: splitPipe(row.alternate_names).map((name) => ({ name })),
      birthYear: toInt(row.birth_year),
      deathYear: toInt(row.death_year),
      nationality: row.nationality || undefined,
      bio: row.bio || undefined,
      provenance: {
        sourceName,
        sourceExternalId: externalId,
        sourceUrl: row.source_url || undefined,
        confidenceStatus: enumOrDefault(CONFIDENCE_OPTIONS, row.confidence_status, 'sourced') as
          | 'verified'
          | 'sourced'
          | 'inferred'
          | 'needs_review',
        importBatch: batch,
      },
    }

    if (existing) {
      await payload.update({ collection: 'people', id: existing.id, data })
      personIdMap.set(externalId, existing.id)
      peopleUpdated += 1
    } else {
      const created = await payload.create({ collection: 'people', data })
      personIdMap.set(externalId, created.id)
      peopleCreated += 1
    }
  }

  const compCreditsByExtId = new Map<
    string,
    Array<{
      person: number
      role: 'composer' | 'lyricist' | 'translator' | 'text_source'
      attributionNote?: string
    }>
  >()

  for (const row of compPeopleRows) {
    const personId = personIdMap.get(row.person_external_id)
    if (!personId) continue
    const list = compCreditsByExtId.get(row.composition_external_id) ?? []
    const role = (['composer', 'lyricist', 'translator', 'text_source'].includes(row.role)
      ? row.role
      : 'composer') as 'composer' | 'lyricist' | 'translator' | 'text_source'
    list.push({
      person: personId as number,
      role,
      attributionNote: row.attribution_note || undefined,
    })
    compCreditsByExtId.set(row.composition_external_id, list)
  }

  const compositionIdMap = new Map<string, number | string>()
  let compCreated = 0
  let compUpdated = 0

  for (const row of compositionRows) {
    const sourceName = row.source_name || 'csv'
    const externalId = row.external_id
    const baseSlug = row.slug ? slugify(row.slug) : slugify(`${row.title}-${externalId}`)
    const existing = await findByProvenanceOrSlug(
      payload,
      'compositions',
      sourceName,
      externalId,
      baseSlug,
    )

    const languageIds = await Promise.all(
      splitPipe(row.languages).map((name) => ensureTaxonomy(payload, 'languages', name, languageCache)),
    )
    const genreIds = await Promise.all(
      splitPipe(row.genres).map((name) => ensureTaxonomy(payload, 'genres', name, genreCache)),
    )

    const data = {
      title: row.title,
      slug: existing?.slug || baseSlug,
      alternateTitles: splitPipe(row.alternate_titles).map((title) => ({ title })),
      credits: compCreditsByExtId.get(externalId) ?? [],
      languages: languageIds as number[],
      genres: genreIds as number[],
      period: enumOrDefault(PERIOD_OPTIONS, row.period, 'unknown') as
        | 'medieval'
        | 'renaissance'
        | 'baroque'
        | 'classical'
        | 'romantic'
        | 'modern_20c'
        | 'contemporary_21c'
        | 'traditional_folk'
        | 'unknown',
      compositionYear: toInt(row.composition_year),
      compositionYearDisplay: row.composition_year_display || undefined,
      durationSeconds: toInt(row.duration_seconds),
      textIncipit: row.text_incipit || undefined,
      textSource: row.text_source || undefined,
      summary: row.summary || undefined,
      provenance: {
        sourceName,
        sourceExternalId: externalId,
        sourceUrl: row.source_url || undefined,
        confidenceStatus: enumOrDefault(CONFIDENCE_OPTIONS, row.confidence_status, 'sourced') as
          | 'verified'
          | 'sourced'
          | 'inferred'
          | 'needs_review',
        importBatch: batch,
      },
    }

    if (existing) {
      await payload.update({ collection: 'compositions', id: existing.id, data })
      compositionIdMap.set(externalId, existing.id)
      compUpdated += 1
    } else {
      const created = await payload.create({ collection: 'compositions', data })
      compositionIdMap.set(externalId, created.id)
      compCreated += 1
    }
  }

  let arrCreated = 0
  let arrUpdated = 0

  for (const row of arrangementRows) {
    const compositionId = compositionIdMap.get(row.composition_external_id)
    if (!compositionId) continue

    const sourceName = row.source_name || 'csv'
    const externalId = row.external_id
    const slug = row.slug ? slugify(row.slug) : slugify(`${row.composition_external_id}-${externalId}`)
    const existing = await findByProvenanceOrSlug(payload, 'arrangements', sourceName, externalId, slug)

    const credits: Array<{ person: number; role: 'arranger' | 'editor' | 'orchestrator' | 'translator' }> = []
    if (row.arranger_external_id && personIdMap.has(row.arranger_external_id)) {
      credits.push({
        person: personIdMap.get(row.arranger_external_id) as number,
        role: 'arranger',
      })
    }
    if (row.editor_external_id && personIdMap.has(row.editor_external_id)) {
      credits.push({
        person: personIdMap.get(row.editor_external_id) as number,
        role: 'editor',
      })
    }

    const scoreLinks =
      row.score_link_url && row.score_link_label
        ? [
            {
              label: row.score_link_label,
              url: row.score_link_url,
              accessType: enumOrDefault(
                SCORE_ACCESS_OPTIONS,
                row.score_link_access_type,
                'free_public_domain',
              ) as 'free_public_domain' | 'publisher_purchase' | 'rental' | 'reference',
            },
          ]
        : []

    const data = {
      composition: compositionId as number,
      editionTitle: row.edition_title || undefined,
      slug: existing?.slug || slug,
      credits,
      voicingCategory: enumOrDefault(VOICING_OPTIONS, row.voicing_category, 'satb') as
        | 'satb'
        | 'ssa'
        | 'ssaa'
        | 'ttbb'
        | 'sab'
        | 'sa'
        | 'tb'
        | 'unison'
        | 'double_choir'
        | 'mixed_divisi'
        | 'other',
      vocalForces: row.vocal_forces || undefined,
      accompaniment: enumOrDefault(ACCOMPANIMENT_OPTIONS, row.accompaniment, 'a_cappella') as
        | 'a_cappella'
        | 'piano'
        | 'organ'
        | 'keyboard'
        | 'orchestra'
        | 'chamber'
        | 'percussion'
        | 'other',
      instrumentationDetail: row.instrumentation_detail || undefined,
      publisher: row.publisher || undefined,
      catalogNumber: row.catalog_number || undefined,
      publicationYear: toInt(row.publication_year),
      difficulty: toInt(row.difficulty),
      durationSecondsOverride: toInt(row.duration_seconds_override),
      scoreLinks,
      provenance: {
        sourceName,
        sourceExternalId: externalId,
        sourceUrl: row.source_url || undefined,
        confidenceStatus: enumOrDefault(CONFIDENCE_OPTIONS, row.confidence_status, 'sourced') as
          | 'verified'
          | 'sourced'
          | 'inferred'
          | 'needs_review',
        importBatch: batch,
      },
    }

    if (existing) {
      await payload.update({ collection: 'arrangements', id: existing.id, data })
      arrUpdated += 1
    } else {
      await payload.create({ collection: 'arrangements', data })
      arrCreated += 1
    }
  }

  if (withDemoCommunity) {
    await seedDemoCommunity(payload)
    console.log('Seeded demo community users and sample reviews.')
  }

  console.log(
    `Done. People: +${peopleCreated}/~${peopleUpdated}, Compositions: +${compCreated}/~${compUpdated}, Arrangements: +${arrCreated}/~${arrUpdated}`,
  )
  process.exit(0)
}

main().catch((err) => {
  console.error('Import failed:', err)
  process.exit(1)
})
