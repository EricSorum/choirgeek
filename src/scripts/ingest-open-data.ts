import fs from 'node:fs/promises'
import path from 'node:path'
import { slugify } from '../lib/constants'

/**
 * Open-data extraction script for ChoirGeek.
 *
 * Fetches public bibliographic choral repertoire metadata from:
 * 1. CPDL / ChoralWiki MediaWiki API (categories -> works, composers, voicings, score URLs)
 * 2. Wikidata SPARQL endpoint (choral compositions, composers, dates, languages)
 *
 * Outputs normalized CSV files into data/import/:
 *   - people.csv
 *   - compositions.csv
 *   - composition_people.csv
 *   - arrangements.csv
 *
 * Run: pnpm ingest:open-data [--limit 1500]
 */

interface PersonRecord {
  external_id: string
  slug: string
  name: string
  sort_name: string
  alternate_names: string
  birth_year: string
  death_year: string
  nationality: string
  bio: string
  source_name: string
  source_url: string
  confidence_status: string
}

interface CompositionRecord {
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
}

interface CreditRecord {
  composition_external_id: string
  person_external_id: string
  role: string
  attribution_note: string
}

interface ArrangementRecord {
  external_id: string
  slug: string
  composition_external_id: string
  edition_title: string
  voicing_category: string
  vocal_forces: string
  accompaniment: string
  instrumentation_detail: string
  publisher: string
  catalog_number: string
  publication_year: string
  difficulty: string
  duration_seconds_override: string
  arranger_external_id: string
  editor_external_id: string
  score_link_label: string
  score_link_url: string
  score_link_access_type: string
  source_name: string
  source_url: string
  confidence_status: string
}

const USER_AGENT = 'ChoirGeekPrototype/0.1 (https://choirgeek.com; open-data research)'

function parseLimit(argv: string[]): number {
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--limit' && argv[i + 1]) {
      const n = Number.parseInt(argv[i + 1], 10)
      if (Number.isFinite(n) && n > 0) return n
    }
  }
  return 1500
}

function csvEscape(val: string): string {
  if (val.includes('"') || val.includes(',') || val.includes('\n') || val.includes('\r')) {
    return `"${val.replace(/"/g, '""')}"`
  }
  return val
}

function toCsv<T extends object>(headers: Array<keyof T>, rows: T[]): string {
  const lines = [headers.join(',')]
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(String(row[h] ?? ''))).join(','))
  }
  return lines.join('\n') + '\n'
}

function inferPeriodFromYear(yearStr: string): string {
  const year = Number.parseInt(yearStr, 10)
  if (!Number.isFinite(year)) return 'unknown'
  if (year < 1400) return 'medieval'
  if (year < 1600) return 'renaissance'
  if (year < 1750) return 'baroque'
  if (year < 1820) return 'classical'
  if (year < 1915) return 'romantic'
  if (year < 2000) return 'modern_20c'
  return 'contemporary_21c'
}

function sortNameFromDisplay(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length <= 1) return name.trim()
  return `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(' ')}`
}

async function fetchCpdlCategoryMembers(
  category: string,
  voicingCategory: string,
  maxItems: number,
): Promise<Array<{ pageid: number; title: string; voicingCategory: string }>> {
  const collected: Array<{ pageid: number; title: string; voicingCategory: string }> = []
  let cmcontinue: string | undefined

  while (collected.length < maxItems) {
    const url = new URL('https://www.cpdl.org/wiki/api.php')
    url.searchParams.set('action', 'query')
    url.searchParams.set('list', 'categorymembers')
    url.searchParams.set('cmtitle', category)
    url.searchParams.set('cmnamespace', '0')
    url.searchParams.set('cmlimit', String(Math.min(500, maxItems - collected.length)))
    url.searchParams.set('format', 'json')
    if (cmcontinue) url.searchParams.set('cmcontinue', cmcontinue)

    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) {
      throw new Error(`CPDL API error (${res.status}) for ${category}`)
    }
    const json = (await res.json()) as {
      query?: { categorymembers?: Array<{ pageid: number; title: string }> }
      continue?: { cmcontinue?: string }
    }

    const members = json.query?.categorymembers ?? []
    for (const m of members) {
      collected.push({ pageid: m.pageid, title: m.title, voicingCategory })
    }

    cmcontinue = json.continue?.cmcontinue
    if (!cmcontinue || members.length === 0) break
  }

  return collected
}

function parseCpdlTitle(rawTitle: string): { workTitle: string; composerName: string } | null {
  // CPDL page titles typically follow: "Work Title (Composer Name)"
  const match = rawTitle.match(/^(.+?)\s+\(([^()]+)\)$/)
  if (!match) return null
  const workTitle = match[1].trim()
  const composerName = match[2].trim()
  if (!workTitle || !composerName || composerName.length > 80) return null
  return { workTitle, composerName }
}

async function fetchWikidataChoralWorks(limit: number) {
  const sparql = `
SELECT DISTINCT ?work ?workLabel ?composer ?composerLabel ?birthYear ?deathYear ?langLabel ?genreLabel ?year ?cpdlId WHERE {
  {
    ?work wdt:P31/wdt:P279* wd:Q1076513 .
  } UNION {
    ?work wdt:P136 ?genreClass .
    VALUES ?genreClass { wd:Q1076513 wd:Q188285 wd:Q193355 wd:Q852949 wd:Q217295 wd:Q207978 wd:Q169969 wd:Q174873 }
  } UNION {
    ?work wdt:P870 wd:Q131186 .
  }
  ?work wdt:P86 ?composer .
  OPTIONAL { ?composer wdt:P569 ?birth . BIND(YEAR(?birth) AS ?birthYear) }
  OPTIONAL { ?composer wdt:P570 ?death . BIND(YEAR(?death) AS ?deathYear) }
  OPTIONAL { ?work wdt:P407 ?lang . }
  OPTIONAL { ?work wdt:P136 ?genre . }
  OPTIONAL { ?work wdt:P571 ?inception . BIND(YEAR(?inception) AS ?year) }
  OPTIONAL { ?work wdt:P2886 ?cpdlId . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,la,de,fr,it,es". }
}
LIMIT ${Math.min(limit, 2500)}
`
  const url = new URL('https://query.wikidata.org/sparql')
  url.searchParams.set('query', sparql)
  url.searchParams.set('format', 'json')

  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/sparql-results+json',
    },
  })
  if (!res.ok) {
    throw new Error(`Wikidata SPARQL error (${res.status})`)
  }
  const json = (await res.json()) as {
    results?: { bindings?: Array<Record<string, { value: string }>> }
  }
  return json.results?.bindings ?? []
}

async function main() {
  const limit = parseLimit(process.argv.slice(2))
  const outDir = path.resolve(process.cwd(), 'data/import')
  await fs.mkdir(outDir, { recursive: true })

  const peopleBySlug = new Map<string, PersonRecord>()
  const compositionsBySlug = new Map<string, CompositionRecord>()
  const credits: CreditRecord[] = []
  const creditKeys = new Set<string>()
  const arrangements: ArrangementRecord[] = []
  const arrKeys = new Set<string>()

  const cpdlCategories: Array<{ category: string; voicing: string }> = [
    { category: 'Category:SATB', voicing: 'satb' },
    { category: 'Category:SSA', voicing: 'ssa' },
    { category: 'Category:SSAA', voicing: 'ssaa' },
    { category: 'Category:TTBB', voicing: 'ttbb' },
    { category: 'Category:SAB', voicing: 'sab' },
    { category: 'Category:SSAATTBB', voicing: 'double_choir' },
  ]

  const perCategoryLimit = Math.ceil(limit / cpdlCategories.length)
  console.log(`Fetching up to ${limit} CPDL entries across ${cpdlCategories.length} voicing categories...`)

  for (const cat of cpdlCategories) {
    try {
      const members = await fetchCpdlCategoryMembers(cat.category, cat.voicing, perCategoryLimit)
      console.log(`  ${cat.category}: ${members.length} pages`)
      for (const m of members) {
        if (compositionsBySlug.size >= limit) break
        const parsed = parseCpdlTitle(m.title)
        if (!parsed) continue

        const composerSlug = slugify(parsed.composerName)
        const compSlug = slugify(`${parsed.workTitle}-${parsed.composerName}`)
        if (!composerSlug || !compSlug) continue

        if (!peopleBySlug.has(composerSlug)) {
          peopleBySlug.set(composerSlug, {
            external_id: `cpdl-p-${composerSlug}`,
            slug: composerSlug,
            name: parsed.composerName,
            sort_name: sortNameFromDisplay(parsed.composerName),
            alternate_names: '',
            birth_year: '',
            death_year: '',
            nationality: '',
            bio: '',
            source_name: 'cpdl',
            source_url: `https://www.cpdl.org/wiki/index.php/${encodeURIComponent(parsed.composerName.replace(/ /g, '_'))}`,
            confidence_status: 'sourced',
          })
        }

        const pageUrl = `https://www.cpdl.org/wiki/index.php/${encodeURIComponent(m.title.replace(/ /g, '_'))}`
        if (!compositionsBySlug.has(compSlug)) {
          compositionsBySlug.set(compSlug, {
            external_id: `cpdl-c-${m.pageid}`,
            slug: compSlug,
            title: parsed.workTitle,
            alternate_titles: '',
            languages: '',
            genres: '',
            period: 'unknown',
            composition_year: '',
            composition_year_display: '',
            duration_seconds: '',
            text_incipit: '',
            text_source: '',
            summary: '',
            source_name: 'cpdl',
            source_url: pageUrl,
            confidence_status: 'sourced',
          })
        }

        const comp = compositionsBySlug.get(compSlug)!
        const person = peopleBySlug.get(composerSlug)!
        const cKey = `${comp.external_id}:${person.external_id}:composer`
        if (!creditKeys.has(cKey)) {
          creditKeys.add(cKey)
          credits.push({
            composition_external_id: comp.external_id,
            person_external_id: person.external_id,
            role: 'composer',
            attribution_note: '',
          })
        }

        const arrKey = `${comp.external_id}:${cat.voicing}`
        if (!arrKeys.has(arrKey)) {
          arrKeys.add(arrKey)
          arrangements.push({
            external_id: `cpdl-a-${m.pageid}-${cat.voicing}`,
            slug: `${compSlug}-${cat.voicing}`,
            composition_external_id: comp.external_id,
            edition_title: `${parsed.workTitle} (${cat.voicing.toUpperCase()})`,
            voicing_category: cat.voicing,
            vocal_forces: cat.voicing.toUpperCase(),
            accompaniment: 'a_cappella',
            instrumentation_detail: '',
            publisher: 'CPDL / Public Domain',
            catalog_number: `CPDL #${m.pageid}`,
            publication_year: '',
            difficulty: '',
            duration_seconds_override: '',
            arranger_external_id: '',
            editor_external_id: '',
            score_link_label: 'CPDL Free Score',
            score_link_url: pageUrl,
            score_link_access_type: 'free_public_domain',
            source_name: 'cpdl',
            source_url: pageUrl,
            confidence_status: 'inferred',
          })
        }
      }
    } catch (err) {
      console.warn(`Skipping ${cat.category}:`, err)
    }
  }

  console.log('Querying Wikidata SPARQL for choral works...')
  try {
    const wdRows = await fetchWikidataChoralWorks(Math.min(limit, 2500))
    console.log(`  Wikidata rows: ${wdRows.length}`)
    for (const row of wdRows) {
      const workTitle = row.workLabel?.value?.trim()
      const composerName = row.composerLabel?.value?.trim()
      const workUri = row.work?.value ?? ''
      const wdId = workUri.split('/').pop() ?? ''
      if (!workTitle || !composerName || /^Q\d+$/.test(workTitle) || /^Q\d+$/.test(composerName)) {
        continue
      }

      const composerSlug = slugify(composerName)
      const compSlug = slugify(`${workTitle}-${composerName}`)
      if (!composerSlug || !compSlug) continue

      const existingPerson = peopleBySlug.get(composerSlug)
      if (!existingPerson) {
        peopleBySlug.set(composerSlug, {
          external_id: `wd-p-${composerSlug}`,
          slug: composerSlug,
          name: composerName,
          sort_name: sortNameFromDisplay(composerName),
          alternate_names: '',
          birth_year: row.birthYear?.value ?? '',
          death_year: row.deathYear?.value ?? '',
          nationality: '',
          bio: '',
          source_name: 'wikidata',
          source_url: row.composer?.value ?? '',
          confidence_status: 'sourced',
        })
      } else {
        if (!existingPerson.birth_year && row.birthYear?.value) {
          existingPerson.birth_year = row.birthYear.value
        }
        if (!existingPerson.death_year && row.deathYear?.value) {
          existingPerson.death_year = row.deathYear.value
        }
      }

      const existingComp = compositionsBySlug.get(compSlug)
      const year = row.year?.value ?? ''
      const genreLabel = row.genreLabel?.value?.trim() ?? ''
      const safeGenre = /^Q\d+$/.test(genreLabel) ? '' : genreLabel
      if (!existingComp && compositionsBySlug.size < limit) {
        compositionsBySlug.set(compSlug, {
          external_id: `wd-c-${wdId}`,
          slug: compSlug,
          title: workTitle,
          alternate_titles: '',
          languages: row.langLabel?.value ?? '',
          genres: safeGenre,
          period: inferPeriodFromYear(year),
          composition_year: year,
          composition_year_display: year,
          duration_seconds: '',
          text_incipit: '',
          text_source: '',
          summary: '',
          source_name: 'wikidata',
          source_url: workUri,
          confidence_status: 'sourced',
        })
        const person = peopleBySlug.get(composerSlug)!
        credits.push({
          composition_external_id: `wd-c-${wdId}`,
          person_external_id: person.external_id,
          role: 'composer',
          attribution_note: '',
        })
        if (row.cpdlId?.value) {
          const cpdlUrl = `https://www.cpdl.org/wiki/index.php/${encodeURIComponent(row.cpdlId.value.replace(/ /g, '_'))}`
          arrangements.push({
            external_id: `wd-a-${wdId}-cpdl`,
            slug: `${compSlug}-cpdl`,
            composition_external_id: `wd-c-${wdId}`,
            edition_title: `${workTitle} (CPDL Reference)`,
            voicing_category: 'other',
            vocal_forces: '',
            accompaniment: 'a_cappella',
            instrumentation_detail: '',
            publisher: 'CPDL / Public Domain',
            catalog_number: '',
            publication_year: '',
            difficulty: '',
            duration_seconds_override: '',
            arranger_external_id: '',
            editor_external_id: '',
            score_link_label: 'CPDL Free Score',
            score_link_url: cpdlUrl,
            score_link_access_type: 'free_public_domain',
            source_name: 'wikidata',
            source_url: workUri,
            confidence_status: 'inferred',
          })
        }
      } else if (existingComp) {
        if (!existingComp.composition_year && year) {
          existingComp.composition_year = year
          existingComp.composition_year_display = year
          existingComp.period = inferPeriodFromYear(year)
        }
        if (!existingComp.languages && row.langLabel?.value) {
          existingComp.languages = row.langLabel.value
        }
      }
    }
  } catch (err) {
    console.warn('Wikidata enrichment skipped:', err)
  }

  const people = Array.from(peopleBySlug.values())
  const compositions = Array.from(compositionsBySlug.values())

  await Promise.all([
    fs.writeFile(
      path.join(outDir, 'people.csv'),
      toCsv<PersonRecord>(
        [
          'external_id',
          'slug',
          'name',
          'sort_name',
          'alternate_names',
          'birth_year',
          'death_year',
          'nationality',
          'bio',
          'source_name',
          'source_url',
          'confidence_status',
        ],
        people,
      ),
    ),
    fs.writeFile(
      path.join(outDir, 'compositions.csv'),
      toCsv<CompositionRecord>(
        [
          'external_id',
          'slug',
          'title',
          'alternate_titles',
          'languages',
          'genres',
          'period',
          'composition_year',
          'composition_year_display',
          'duration_seconds',
          'text_incipit',
          'text_source',
          'summary',
          'source_name',
          'source_url',
          'confidence_status',
        ],
        compositions,
      ),
    ),
    fs.writeFile(
      path.join(outDir, 'composition_people.csv'),
      toCsv<CreditRecord>(
        ['composition_external_id', 'person_external_id', 'role', 'attribution_note'],
        credits,
      ),
    ),
    fs.writeFile(
      path.join(outDir, 'arrangements.csv'),
      toCsv<ArrangementRecord>(
        [
          'external_id',
          'slug',
          'composition_external_id',
          'edition_title',
          'voicing_category',
          'vocal_forces',
          'accompaniment',
          'instrumentation_detail',
          'publisher',
          'catalog_number',
          'publication_year',
          'difficulty',
          'duration_seconds_override',
          'arranger_external_id',
          'editor_external_id',
          'score_link_label',
          'score_link_url',
          'score_link_access_type',
          'source_name',
          'source_url',
          'confidence_status',
        ],
        arrangements,
      ),
    ),
  ])

  console.log(
    `Wrote CSVs to ${outDir}: ${people.length} people, ${compositions.length} compositions, ${arrangements.length} arrangements.`,
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
