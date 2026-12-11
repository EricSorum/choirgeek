import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import readline from 'node:readline/promises'
import { parse } from 'csv-parse/sync'
import { getPayload, type Payload, type PayloadRequest } from 'payload'
import config from '../payload.config'
import { CONFIDENCE_OPTIONS, PERIOD_OPTIONS, slugify } from '../lib/constants'

type TargetKind = 'LOCAL' | 'REMOTE_HOSTED'

interface SeedRow {
  external_id: string
  slug: string
  title: string
  alternate_titles: string
  languages: string
  genres: string
  period: string
  composition_year: string
  composition_year_display: string
  duration_seconds: string
  text_incipit: string
  text_source: string
  summary: string
  source_name: string
  source_url: string
  confidence_status: string
  composer_names: string
  composer_roles: string
  work_type: string
}

function getTargetSummary(): {
  kind: TargetKind
  host: string
  port: string
  db: string
} {
  const raw =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.POSTGRES_URL ||
    ''
  if (!raw) {
    throw new Error(
      'No database URL found in DATABASE_URL, POSTGRES_URL_NON_POOLING, or POSTGRES_URL.',
    )
  }
  const u = new URL(raw)
  const isLocal = u.hostname === '127.0.0.1' || u.hostname === 'localhost'
  return {
    kind: isLocal ? 'LOCAL' : 'REMOTE_HOSTED',
    host: u.hostname,
    port: u.port || '5432',
    db: u.pathname.replace(/^\//, '') || 'postgres',
  }
}

function parseArgs(argv: string[]) {
  let file = 'data/misc/choirgeek_choral_repertoire_seed.csv'
  let reset = false
  let confirmReset = ''
  let withDemoCommunity = false

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--file' && argv[i + 1]) {
      file = argv[i + 1]
      i += 1
    } else if (arg.startsWith('--file=')) {
      file = arg.slice('--file='.length)
    } else if (arg === '--reset') {
      reset = true
    } else if (arg === '--confirm-reset' && argv[i + 1]) {
      confirmReset = argv[i + 1].trim()
      i += 1
    } else if (arg.startsWith('--confirm-reset=')) {
      confirmReset = arg.slice('--confirm-reset='.length).trim()
    } else if (arg === '--with-demo-community') {
      withDemoCommunity = true
    }
  }

  return {
    file: path.resolve(process.cwd(), file),
    reset,
    confirmReset,
    withDemoCommunity,
  }
}

function splitDelimited(val: string | undefined): string[] {
  if (!val) return []
  return val
    .split(/[|/]/)
    .map((v) => v.trim())
    .filter(Boolean)
}

function titleCaseLabel(val: string): string {
  return val
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word) return ''
      if (word.includes('-')) {
        return word
          .split('-')
          .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
          .join('-')
      }
      return word[0].toUpperCase() + word.slice(1)
    })
    .join(' ')
}

function mapPeriod(raw: string | undefined): (typeof PERIOD_OPTIONS)[number]['value'] {
  const val = (raw ?? '').trim().toLowerCase()
  if (val === 'modern') return 'modern_20c'
  if (val === 'contemporary') return 'contemporary_21c'
  const match = PERIOD_OPTIONS.find((p) => p.value === val)
  return match ? match.value : 'unknown'
}

function mapConfidence(
  raw: string | undefined,
): (typeof CONFIDENCE_OPTIONS)[number]['value'] {
  const val = (raw ?? '').trim().toLowerCase()
  if (val === 'needs_human_verification') return 'needs_review'
  const match = CONFIDENCE_OPTIONS.find((c) => c.value === val)
  return match ? match.value : 'sourced'
}

function toInt(val: string | undefined): number | undefined {
  if (!val || !val.trim()) return undefined
  const parsed = Number.parseInt(val.trim(), 10)
  return Number.isFinite(parsed) ? parsed : undefined
}

function sortNameFromDisplay(name: string): string {
  const trimmed = name.trim()
  if (!trimmed || trimmed.toLowerCase() === 'traditional') return trimmed
  const parts = trimmed.split(/\s+/)
  if (parts.length <= 1) return trimmed
  return `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(' ')}`
}

function parseComposerField(raw: string | undefined): {
  composerName: string
  arrangerName: string | null
} {
  const value = (raw ?? '').trim()
  const arrMatch = value.match(/^(.+?)\s*\/\s*arr\.\s*(.+)$/i)
  if (arrMatch) {
    return {
      composerName: arrMatch[1].trim(),
      arrangerName: arrMatch[2].trim(),
    }
  }
  return {
    composerName: value,
    arrangerName: null,
  }
}

async function confirmDestructiveReset(
  target: { kind: TargetKind; host: string; port: string; db: string },
  confirmResetFlag: string,
): Promise<void> {
  if (confirmResetFlag) {
    if (confirmResetFlag !== target.kind) {
      throw new Error(
        `Confirmation mismatch: --confirm-reset=${confirmResetFlag} does not match target environment ${target.kind} (${target.host}:${target.port}/${target.db}).`,
      )
    }
    return
  }

  if (!process.stdin.isTTY) {
    throw new Error(
      `Destructive --reset aborted in non-interactive mode. Pass --confirm-reset=${target.kind} to confirm replacing ${target.kind} (${target.host}:${target.port}/${target.db}).`,
    )
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  try {
    const answer = await rl.question(
      `Type "${target.kind}" to confirm replacing catalog data in ${target.host}:${target.port}/${target.db}: `,
    )
    if (answer.trim() !== target.kind) {
      throw new Error('Reset cancelled by user.')
    }
  } finally {
    rl.close()
  }
}

async function clearCollection(
  payload: Payload,
  req: PayloadRequest,
  collection:
    | 'collection-items'
    | 'reviews'
    | 'arrangements'
    | 'compositions'
    | 'people'
    | 'genres'
    | 'languages',
): Promise<number> {
  let deleted = 0
  while (true) {
    const batch = await payload.find({
      collection,
      limit: 100,
      depth: 0,
      overrideAccess: true,
      req,
    })
    if (batch.docs.length === 0) break
    for (const doc of batch.docs) {
      await payload.delete({
        collection,
        id: doc.id,
        overrideAccess: true,
        req,
      })
      deleted += 1
    }
  }
  console.log(`  Cleared ${deleted} from ${collection}`)
  return deleted
}

async function ensureTaxonomy(
  payload: Payload,
  req: PayloadRequest,
  collection: 'languages' | 'genres',
  name: string,
  cache: Map<string, number>,
): Promise<number> {
  const slug = slugify(name)
  const cached = cache.get(slug)
  if (cached !== undefined) return cached

  const existing = await payload.find({
    collection,
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    req,
  })
  if (existing.docs[0]) {
    cache.set(slug, existing.docs[0].id as number)
    return existing.docs[0].id as number
  }

  const created = await payload.create({
    collection,
    data: { name: name.trim(), slug },
    overrideAccess: true,
    req,
  })
  cache.set(slug, created.id as number)
  return created.id as number
}

async function ensurePerson(
  payload: Payload,
  req: PayloadRequest,
  name: string,
  sourceName: string,
  confidenceStatus: (typeof CONFIDENCE_OPTIONS)[number]['value'],
  batch: string,
  cache: Map<string, number>,
): Promise<{ id: number; created: boolean }> {
  const slug = slugify(name)
  const cached = cache.get(slug)
  if (cached !== undefined) return { id: cached, created: false }

  const existing = await payload.find({
    collection: 'people',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    req,
  })
  if (existing.docs[0]) {
    const id = existing.docs[0].id as number
    cache.set(slug, id)
    return { id, created: false }
  }

  const created = await payload.create({
    collection: 'people',
    data: {
      name,
      sortName: sortNameFromDisplay(name),
      slug,
      provenance: {
        sourceName,
        sourceExternalId: `person-${slug}`,
        confidenceStatus,
        importBatch: batch,
      },
    },
    overrideAccess: true,
    req,
  })
  const id = created.id as number
  cache.set(slug, id)
  return { id, created: true }
}

async function seedDemoCommunity(payload: Payload, req: PayloadRequest) {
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

  const userIds: Record<string, number> = {}
  for (const u of demoUsers) {
    const existing = await payload.find({
      collection: 'users',
      where: { email: { equals: u.email } },
      limit: 1,
      depth: 0,
      req,
    })
    if (existing.docs[0]) {
      userIds[u.username] = existing.docs[0].id as number
    } else {
      const created = await payload.create({
        collection: 'users',
        data: u,
        overrideAccess: true,
        req,
      })
      userIds[u.username] = created.id as number
    }
  }

  const sampleReviews = [
    {
      username: 'sarah_conductor',
      compSlug: 'ave-verum-corpus-k-618-wolfgang-amadeus-mozart',
      rating: 5,
      perspective: 'conductor' as const,
      perceivedDifficulty: 2,
      title: 'A masterclass in phrasing and breath control',
      body: 'Accessible notes for an intermediate community choir, yet the harmonic modulation rewards meticulous tuning and legato line.',
    },
    {
      username: 'marcus_tenor',
      compSlug: 'sicut-cervus-giovanni-pierluigi-da-palestrina',
      rating: 5,
      perspective: 'singer' as const,
      perceivedDifficulty: 3,
      title: 'Pure joy to sing in a resonant room',
      body: 'Every voice part gets soaring imitative entries. Keep vibrato minimal so the suspensions lock into place.',
    },
    {
      username: 'sarah_conductor',
      compSlug: 'bogor-ditse-devo-sergei-rachmaninoff',
      rating: 5,
      perspective: 'conductor' as const,
      perceivedDifficulty: 4,
      title: 'Lush dynamic arc in under three minutes',
      body: 'Works wonderfully as an opening or encore piece. Sopranos need solid support on the sustained climax.',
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
      req,
    })
    if (!comp.docs[0]) continue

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
      req,
    })
    if (existing.docs.length === 0) {
      await payload.create({
        collection: 'reviews',
        data: {
          user: userId,
          composition: comp.docs[0].id as number,
          rating: rev.rating,
          perspective: rev.perspective,
          perceivedDifficulty: rev.perceivedDifficulty,
          title: rev.title,
          body: rev.body,
          status: 'published',
        },
        overrideAccess: true,
        req,
      })
    }
  }
}

async function main() {
  const { file, reset, confirmReset, withDemoCommunity } = parseArgs(process.argv.slice(2))
  const target = getTargetSummary()
  const batch = `seed-${new Date().toISOString().slice(0, 10)}`

  console.log(`Target database: [${target.kind}] ${target.host}:${target.port}/${target.db}`)
  console.log(`Seed CSV: ${file}`)

  const raw = await fs.readFile(file, 'utf8')
  const rows = parse(raw, {
    bom: true,
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as SeedRow[]

  if (rows.length === 0) {
    throw new Error(`CSV file is empty: ${file}`)
  }
  if (!rows[0].external_id || !rows[0].slug || !rows[0].title) {
    throw new Error('CSV is missing required columns (external_id, slug, title).')
  }

  const payload = await getPayload({ config })

  const preCounts = {
    users: (await payload.count({ collection: 'users', overrideAccess: true })).totalDocs,
    people: (await payload.count({ collection: 'people', overrideAccess: true })).totalDocs,
    compositions: (await payload.count({ collection: 'compositions', overrideAccess: true })).totalDocs,
    arrangements: (await payload.count({ collection: 'arrangements', overrideAccess: true })).totalDocs,
    languages: (await payload.count({ collection: 'languages', overrideAccess: true })).totalDocs,
    genres: (await payload.count({ collection: 'genres', overrideAccess: true })).totalDocs,
    reviews: (await payload.count({ collection: 'reviews', overrideAccess: true })).totalDocs,
    collectionItems: (
      await payload.count({ collection: 'collection-items', overrideAccess: true })
    ).totalDocs,
  }
  console.log('Existing counts:', JSON.stringify(preCounts))
  console.log(`Preserved collection: users (${preCounts.users} records will NOT be deleted)`)

  if (reset) {
    await confirmDestructiveReset(target, confirmReset)
  }

  const transactionID = await payload.db.beginTransaction()
  if (!transactionID) {
    throw new Error('Failed to start database transaction.')
  }
  const txReq = (): PayloadRequest =>
    ({ payload, transactionID, context: {} }) as PayloadRequest

  try {
    if (reset) {
      console.log('Resetting catalog collections inside transaction...')
      await clearCollection(payload, txReq(), 'collection-items')
      await clearCollection(payload, txReq(), 'reviews')
      await clearCollection(payload, txReq(), 'arrangements')
      await clearCollection(payload, txReq(), 'compositions')
      await clearCollection(payload, txReq(), 'people')
      await clearCollection(payload, txReq(), 'genres')
      await clearCollection(payload, txReq(), 'languages')
    }

    const languageCache = new Map<string, number>()
    const genreCache = new Map<string, number>()
    const personCache = new Map<string, number>()

    let peopleCreated = 0
    let compCreated = 0
    let compUpdated = 0
    let arrCreated = 0

    for (const row of rows) {
      const sourceName = row.source_name || 'curated_seed_list'
      const confidenceStatus = mapConfidence(row.confidence_status)
      const { composerName, arrangerName } = parseComposerField(row.composer_names)

      const credits: Array<{
        person: number
        role: 'composer' | 'lyricist' | 'translator' | 'text_source'
        attributionNote?: string
      }> = []

      if (composerName) {
        const res = await ensurePerson(
          payload,
          txReq(),
          composerName,
          sourceName,
          confidenceStatus,
          batch,
          personCache,
        )
        if (res.created) peopleCreated += 1
        credits.push({
          person: res.id,
          role: 'composer',
        })
      }

      let arrangerId: number | null = null
      if (arrangerName) {
        const res = await ensurePerson(
          payload,
          txReq(),
          arrangerName,
          sourceName,
          confidenceStatus,
          batch,
          personCache,
        )
        if (res.created) peopleCreated += 1
        arrangerId = res.id
      }

      const languageIds = await Promise.all(
        splitDelimited(row.languages).map((name) =>
          ensureTaxonomy(payload, txReq(), 'languages', name, languageCache),
        ),
      )

      const rawGenreTokens = [
        ...splitDelimited(row.genres).map(titleCaseLabel),
        ...(row.work_type ? [titleCaseLabel(row.work_type)] : []),
      ]
      const uniqueGenreTokens = Array.from(new Set(rawGenreTokens.filter(Boolean)))
      const genreIds = await Promise.all(
        uniqueGenreTokens.map((name) =>
          ensureTaxonomy(payload, txReq(), 'genres', name, genreCache),
        ),
      )

      const slug = row.slug ? slugify(row.slug) : slugify(`${row.title}-${composerName}`)
      const existingComp = await payload.find({
        collection: 'compositions',
        where: {
          or: [
            {
              and: [
                { 'provenance.sourceName': { equals: sourceName } },
                { 'provenance.sourceExternalId': { equals: row.external_id } },
              ],
            },
            { slug: { equals: slug } },
          ],
        },
        limit: 1,
        depth: 0,
        req: txReq(),
      })

      const compData = {
        title: row.title,
        slug: existingComp.docs[0]?.slug || slug,
        alternateTitles: splitDelimited(row.alternate_titles).map((title) => ({ title })),
        credits,
        languages: languageIds,
        genres: genreIds,
        period: mapPeriod(row.period),
        compositionYear: toInt(row.composition_year),
        compositionYearDisplay: row.composition_year_display || undefined,
        durationSeconds: toInt(row.duration_seconds),
        textIncipit: row.text_incipit || undefined,
        textSource: row.text_source || undefined,
        summary: row.summary || undefined,
        provenance: {
          sourceName,
          sourceExternalId: row.external_id,
          sourceUrl: row.source_url || undefined,
          confidenceStatus,
          importBatch: batch,
        },
      }

      let compositionId: number
      if (existingComp.docs[0]) {
        await payload.update({
          collection: 'compositions',
          id: existingComp.docs[0].id,
          data: compData,
          overrideAccess: true,
          req: txReq(),
        })
        compositionId = existingComp.docs[0].id as number
        compUpdated += 1
      } else {
        const created = await payload.create({
          collection: 'compositions',
          data: compData,
          overrideAccess: true,
          req: txReq(),
        })
        compositionId = created.id as number
        compCreated += 1
      }

      if (arrangerId !== null && arrangerName) {
        const arrExtId = `${row.external_id}-arr`
        const arrSlug = slugify(`${slug}-arr-${arrangerName}`)
        const existingArr = await payload.find({
          collection: 'arrangements',
          where: {
            or: [
              {
                and: [
                  { 'provenance.sourceName': { equals: sourceName } },
                  { 'provenance.sourceExternalId': { equals: arrExtId } },
                ],
              },
              { slug: { equals: arrSlug } },
            ],
          },
          limit: 1,
          depth: 0,
          req: txReq(),
        })

        const arrData = {
          composition: compositionId,
          editionTitle: `${row.title} (arr. ${arrangerName})`,
          slug: existingArr.docs[0]?.slug || arrSlug,
          credits: [{ person: arrangerId, role: 'arranger' as const }],
          voicingCategory: 'other' as const,
          accompaniment: 'other' as const,
          provenance: {
            sourceName,
            sourceExternalId: arrExtId,
            confidenceStatus,
            importBatch: batch,
          },
        }

        if (existingArr.docs[0]) {
          await payload.update({
            collection: 'arrangements',
            id: existingArr.docs[0].id,
            data: arrData,
            overrideAccess: true,
            req: txReq(),
          })
        } else {
          await payload.create({
            collection: 'arrangements',
            data: arrData,
            overrideAccess: true,
            req: txReq(),
          })
          arrCreated += 1
        }
      }
    }

    if (withDemoCommunity) {
      await seedDemoCommunity(payload, txReq())
      console.log('Seeded demo community users and sample reviews.')
    }

    await payload.db.commitTransaction(transactionID)
    console.log(
      `Committed transaction. People: +${peopleCreated}, Compositions: +${compCreated}/~${compUpdated}, Arrangements: +${arrCreated}`,
    )
    process.exit(0)
  } catch (err) {
    console.error('Error during replacement; rolling back transaction...')
    await payload.db.rollbackTransaction(transactionID)
    throw err
  }
}

main().catch((err) => {
  console.error('Repertoire seed failed:', err)
  process.exit(1)
})
