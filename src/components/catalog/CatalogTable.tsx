import Link from 'next/link'
import { ArrowDown, ArrowUp, ArrowUpDown, Music } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { buildCatalogUrl, type CatalogFilters } from '@/lib/catalog-url'
import {
  ACCOMPANIMENT_OPTIONS,
  PERIOD_OPTIONS,
  VOICING_OPTIONS,
  formatDuration,
  labelFor,
} from '@/lib/constants'
import type { Composition, Genre, Language, Person } from '@/payload-types'

interface Props {
  works: Composition[]
  filters: CatalogFilters
  startIndex: number
}

function getCreditsForDisplay(work: Composition): Person[] {
  const credits = work.credits ?? []
  const composers = credits
    .filter((c) => c.role === 'composer' && c.person && typeof c.person === 'object')
    .map((c) => c.person as Person)
  if (composers.length > 0) return composers
  return credits
    .filter((c) => c.person && typeof c.person === 'object')
    .map((c) => c.person as Person)
}

function SortableHeader({
  label,
  ascKey,
  descKey,
  filters,
  align = 'left',
}: {
  label: string
  ascKey: string
  descKey: string
  filters: CatalogFilters
  align?: 'left' | 'right'
}) {
  const current = filters.sort || 'rating'
  const isAsc = current === ascKey
  const isDesc = current === descKey
  const nextSort = isAsc ? descKey : ascKey
  const href = buildCatalogUrl(filters, { sort: nextSort, page: 1 })

  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-1 font-semibold text-stone-700 hover:text-stone-950 ${
        align === 'right' ? 'justify-end' : ''
      }`}
    >
      <span>{label}</span>
      {isAsc ? (
        <ArrowUp className="size-3 text-primary" />
      ) : isDesc ? (
        <ArrowDown className="size-3 text-primary" />
      ) : (
        <ArrowUpDown className="size-3 text-stone-400" />
      )}
    </Link>
  )
}

export function CatalogTable({ works, filters, startIndex }: Props) {
  if (works.length === 0) {
    return (
      <div className="rounded-md border border-stone-200 bg-white p-10 text-center">
        <p className="text-base font-semibold text-stone-900">No compositions matched</p>
        <p className="mt-1 text-sm text-stone-600">
          Adjust your search query or clear active filters to view the full repertoire catalog.
        </p>
        <Link
          href="/catalog"
          className="mt-4 inline-flex items-center rounded-md bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Reset all filters
        </Link>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-md border border-stone-200 bg-white">
      <Table>
        <TableHeader className="bg-stone-100/90">
          <TableRow className="border-stone-200 hover:bg-stone-100/90">
            <TableHead className="hidden h-9 w-11 px-2.5 text-right text-[11px] uppercase tracking-wider text-stone-500 sm:table-cell">
              #
            </TableHead>
            <TableHead className="hidden h-9 w-12 px-2 sm:table-cell">
              <span className="sr-only">Score</span>
            </TableHead>
            <TableHead className="h-9 min-w-[220px] px-3 text-xs">
              <SortableHeader label="Title" ascKey="title" descKey="-title" filters={filters} />
            </TableHead>
            <TableHead className="hidden h-9 min-w-[160px] px-3 text-xs md:table-cell">
              <SortableHeader
                label="Composer"
                ascKey="composer"
                descKey="-composer"
                filters={filters}
              />
            </TableHead>
            <TableHead className="hidden h-9 px-3 text-xs md:table-cell">
              <SortableHeader label="Period" ascKey="period" descKey="-period" filters={filters} />
            </TableHead>
            <TableHead className="hidden h-9 px-3 text-xs font-semibold text-stone-700 lg:table-cell">
              Genre
            </TableHead>
            <TableHead className="hidden h-9 px-3 text-xs font-semibold text-stone-700 xl:table-cell">
              Voicing / Accomp.
            </TableHead>
            <TableHead className="hidden h-9 w-20 px-3 text-right text-xs lg:table-cell">
              <SortableHeader
                label="Dur."
                ascKey="duration"
                descKey="-duration"
                filters={filters}
                align="right"
              />
            </TableHead>
            <TableHead className="h-9 w-24 px-3 text-right text-xs">
              <SortableHeader
                label="Rating"
                ascKey="rating"
                descKey="reviews"
                filters={filters}
                align="right"
              />
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {works.map((work, index) => {
            const rank = startIndex + index
            const composers = getCreditsForDisplay(work)
            const genres = (work.genres ?? []).filter(
              (g): g is Genre => typeof g === 'object' && g !== null,
            )
            const languages = (work.languages ?? []).filter(
              (l): l is Language => typeof l === 'object' && l !== null,
            )
            const altTitle = (work.alternateTitles ?? [])[0]?.title
            const periodLabel =
              work.period && work.period !== 'unknown'
                ? labelFor(PERIOD_OPTIONS, work.period)
                : null

            const voicings = (work.voicingSummary ?? []).map((v) => labelFor(VOICING_OPTIONS, v))
            const accs = (work.accompanimentSummary ?? []).map((a) =>
              labelFor(ACCOMPANIMENT_OPTIONS, a),
            )
            const hasForces = voicings.length > 0 || accs.length > 0
            const hasRatings = (work.ratingCount ?? 0) > 0 && (work.ratingAverage ?? 0) > 0

            const subParts: string[] = []
            if (work.compositionYearDisplay) subParts.push(work.compositionYearDisplay)
            if (languages.length > 0) subParts.push(languages.map((l) => l.name).join('/'))
            if (altTitle) subParts.push(`Alt: ${altTitle}`)

            return (
              <TableRow
                key={work.id}
                className="border-stone-200/80 odd:bg-white even:bg-stone-50/40 hover:bg-amber-50/40"
              >
                <TableCell className="hidden px-2.5 py-2 text-right text-xs font-medium tabular-nums text-stone-400 sm:table-cell">
                  {rank}
                </TableCell>

                <TableCell className="hidden px-2 py-2 sm:table-cell">
                  <Link
                    href={`/works/${work.slug}`}
                    aria-label={work.title}
                    className="flex h-10 w-9 items-center justify-center rounded-xs border border-stone-200 bg-stone-100/70 text-stone-400 transition hover:border-amber-800/40 hover:text-amber-900"
                  >
                    <Music className="size-4" />
                  </Link>
                </TableCell>

                <TableCell className="max-w-[340px] whitespace-normal px-3 py-2 align-middle">
                  <Link
                    href={`/works/${work.slug}`}
                    className="text-sm font-semibold leading-snug text-stone-900 hover:text-primary hover:underline"
                  >
                    {work.title}
                  </Link>
                  {subParts.length > 0 && (
                    <p className="mt-0.5 truncate text-[11px] text-stone-500">
                      {subParts.join(' · ')}
                    </p>
                  )}

                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600 md:hidden">
                    {composers.length > 0 && (
                      <span>
                        {composers.map((person, idx) => (
                          <span key={person.id}>
                            {idx > 0 && ', '}
                            <Link
                              href={`/people/${person.slug}`}
                              className="font-medium text-stone-700 hover:underline"
                            >
                              {person.name}
                            </Link>
                          </span>
                        ))}
                      </span>
                    )}
                    {periodLabel && (
                      <span className="text-[11px] text-stone-500">· {periodLabel}</span>
                    )}
                    {genres.slice(0, 1).map((g) => (
                      <Badge
                        key={g.id}
                        variant="outline"
                        className="rounded-xs px-1.5 py-0 text-[10px] font-normal text-stone-600"
                      >
                        {g.name}
                      </Badge>
                    ))}
                  </div>
                </TableCell>

                <TableCell className="hidden max-w-[220px] whitespace-normal px-3 py-2 align-middle text-xs text-stone-700 md:table-cell">
                  {composers.length > 0 ? (
                    <div className="leading-snug">
                      {composers.map((person, idx) => (
                        <span key={person.id}>
                          {idx > 0 && ', '}
                          <Link
                            href={`/people/${person.slug}`}
                            className="font-medium text-stone-800 hover:text-primary hover:underline"
                          >
                            {person.name}
                          </Link>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-stone-400">—</span>
                  )}
                </TableCell>

                <TableCell className="hidden px-3 py-2 align-middle text-xs text-stone-600 md:table-cell">
                  {periodLabel ?? <span className="text-stone-400">—</span>}
                </TableCell>

                <TableCell className="hidden max-w-[200px] whitespace-normal px-3 py-2 align-middle lg:table-cell">
                  {genres.length > 0 ? (
                    <div
                      className="flex flex-wrap gap-1"
                      title={genres.map((g) => g.name).join(', ')}
                    >
                      {genres.slice(0, 2).map((g) => (
                        <Badge
                          key={g.id}
                          variant="outline"
                          className="rounded-xs border-stone-200 bg-white px-1.5 py-0 text-[11px] font-normal text-stone-700"
                        >
                          {g.name}
                        </Badge>
                      ))}
                      {genres.length > 2 && (
                        <span className="text-[11px] text-stone-400">+{genres.length - 2}</span>
                      )}
                    </div>
                  ) : (
                    <span className="text-xs text-stone-400">—</span>
                  )}
                </TableCell>

                <TableCell className="hidden max-w-[200px] whitespace-normal px-3 py-2 align-middle xl:table-cell">
                  {hasForces ? (
                    <div className="flex flex-wrap gap-1">
                      {voicings.slice(0, 2).map((v) => (
                        <Badge
                          key={v}
                          variant="secondary"
                          className="rounded-xs bg-amber-900/10 px-1.5 py-0 text-[11px] font-medium text-amber-950"
                        >
                          {v}
                        </Badge>
                      ))}
                      {accs.slice(0, 1).map((a) => (
                        <Badge
                          key={a}
                          variant="secondary"
                          className="rounded-xs px-1.5 py-0 text-[11px] font-normal text-stone-700"
                        >
                          {a}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-stone-400">—</span>
                  )}
                </TableCell>

                <TableCell className="hidden px-3 py-2 text-right align-middle text-xs tabular-nums text-stone-600 lg:table-cell">
                  {work.durationSeconds ? (
                    formatDuration(work.durationSeconds)
                  ) : (
                    <span className="text-stone-400">—</span>
                  )}
                </TableCell>

                <TableCell className="px-3 py-2 text-right align-middle tabular-nums">
                  {hasRatings ? (
                    <div className="inline-flex flex-col items-end">
                      <span className="inline-block rounded-xs bg-primary px-1.5 py-0.5 text-xs font-bold leading-none text-primary-foreground">
                        {(work.ratingAverage ?? 0).toFixed(1)}
                      </span>
                      <span className="mt-0.5 text-[10px] text-stone-500">
                        {work.ratingCount} {work.ratingCount === 1 ? 'rating' : 'ratings'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-stone-400" title="No community ratings yet">
                      —
                    </span>
                  )}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
