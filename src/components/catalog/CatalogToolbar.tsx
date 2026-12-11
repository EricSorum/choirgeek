'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  PER_PAGE_OPTIONS,
  SORT_OPTIONS,
  buildCatalogUrl,
  countActiveCatalogFilters,
  type CatalogFilters,
} from '@/lib/catalog-url'
import {
  ACCOMPANIMENT_OPTIONS,
  DIFFICULTY_OPTIONS,
  DURATION_BUCKETS,
  PERIOD_OPTIONS,
  VOICING_OPTIONS,
  labelFor,
} from '@/lib/constants'
import type { Genre, Language } from '@/payload-types'

interface Props {
  filters: CatalogFilters
  languages: Language[]
  genres: Genre[]
}

const ALL_VALUE = '__all__'

export function CatalogToolbar({ filters, languages, genres }: Props) {
  const router = useRouter()
  const [searchValue, setSearchValue] = useState(filters.q ?? '')
  const [sheetOpen, setSheetOpen] = useState(false)

  const activeCount = countActiveCatalogFilters(filters)

  function navigate(overrides: Partial<CatalogFilters>) {
    router.push(buildCatalogUrl(filters, { ...overrides, page: 1 }))
  }

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault()
    navigate({ q: searchValue.trim() || undefined })
  }

  function handleClearSearch() {
    setSearchValue('')
    navigate({ q: undefined })
  }

  const activeChips: Array<{ key: string; label: string; href: string }> = []
  if (filters.q) {
    activeChips.push({
      key: 'q',
      label: `Search: "${filters.q}"`,
      href: buildCatalogUrl(filters, { q: undefined, page: 1 }),
    })
  }
  if (filters.period) {
    activeChips.push({
      key: 'period',
      label: `Period: ${labelFor(PERIOD_OPTIONS, filters.period)}`,
      href: buildCatalogUrl(filters, { period: undefined, page: 1 }),
    })
  }
  if (filters.genre) {
    const genreName = genres.find((g) => g.slug === filters.genre)?.name ?? filters.genre
    activeChips.push({
      key: 'genre',
      label: `Genre: ${genreName}`,
      href: buildCatalogUrl(filters, { genre: undefined, page: 1 }),
    })
  }
  if (filters.language) {
    const langName = languages.find((l) => l.slug === filters.language)?.name ?? filters.language
    activeChips.push({
      key: 'language',
      label: `Language: ${langName}`,
      href: buildCatalogUrl(filters, { language: undefined, page: 1 }),
    })
  }
  if (filters.voicing) {
    activeChips.push({
      key: 'voicing',
      label: `Voicing: ${labelFor(VOICING_OPTIONS, filters.voicing)}`,
      href: buildCatalogUrl(filters, { voicing: undefined, page: 1 }),
    })
  }
  if (filters.accompaniment) {
    activeChips.push({
      key: 'accompaniment',
      label: `Accompaniment: ${labelFor(ACCOMPANIMENT_OPTIONS, filters.accompaniment)}`,
      href: buildCatalogUrl(filters, { accompaniment: undefined, page: 1 }),
    })
  }
  if (filters.difficulty) {
    activeChips.push({
      key: 'difficulty',
      label: `Difficulty: ${filters.difficulty}/5`,
      href: buildCatalogUrl(filters, { difficulty: undefined, page: 1 }),
    })
  }
  if (filters.duration) {
    const durLabel =
      DURATION_BUCKETS.find((b) => b.value === filters.duration)?.label ?? filters.duration
    activeChips.push({
      key: 'duration',
      label: `Duration: ${durLabel}`,
      href: buildCatalogUrl(filters, { duration: undefined, page: 1 }),
    })
  }

  function renderFacetSelects(compact: boolean) {
    const triggerClass = compact ? 'h-8 w-full bg-white text-xs' : 'h-9 w-full bg-white text-sm'

    return (
      <>
        <div>
          {!compact && (
            <label className="mb-1 block text-xs font-medium text-slate-600">Period</label>
          )}
          <Select
            value={filters.period || ALL_VALUE}
            onValueChange={(val) => {
              navigate({ period: val === ALL_VALUE ? undefined : val })
              if (!compact) setSheetOpen(false)
            }}
          >
            <SelectTrigger className={triggerClass} aria-label="Filter by period">
              <SelectValue placeholder="All periods" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All periods</SelectItem>
              {PERIOD_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          {!compact && (
            <label className="mb-1 block text-xs font-medium text-slate-600">Genre / Form</label>
          )}
          <Select
            value={filters.genre || ALL_VALUE}
            onValueChange={(val) => {
              navigate({ genre: val === ALL_VALUE ? undefined : val })
              if (!compact) setSheetOpen(false)
            }}
          >
            <SelectTrigger className={triggerClass} aria-label="Filter by genre">
              <SelectValue placeholder="All genres" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All genres</SelectItem>
              {genres.map((g) => (
                <SelectItem key={g.id} value={g.slug}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          {!compact && (
            <label className="mb-1 block text-xs font-medium text-slate-600">Language</label>
          )}
          <Select
            value={filters.language || ALL_VALUE}
            onValueChange={(val) => {
              navigate({ language: val === ALL_VALUE ? undefined : val })
              if (!compact) setSheetOpen(false)
            }}
          >
            <SelectTrigger className={triggerClass} aria-label="Filter by language">
              <SelectValue placeholder="All languages" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All languages</SelectItem>
              {languages.map((lang) => (
                <SelectItem key={lang.id} value={lang.slug}>
                  {lang.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          {!compact && (
            <label className="mb-1 block text-xs font-medium text-slate-600">Voicing</label>
          )}
          <Select
            value={filters.voicing || ALL_VALUE}
            onValueChange={(val) => {
              navigate({ voicing: val === ALL_VALUE ? undefined : val })
              if (!compact) setSheetOpen(false)
            }}
          >
            <SelectTrigger className={triggerClass} aria-label="Filter by voicing">
              <SelectValue placeholder="All voicings" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>All voicings</SelectItem>
              {VOICING_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          {!compact && (
            <label className="mb-1 block text-xs font-medium text-slate-600">Accompaniment</label>
          )}
          <Select
            value={filters.accompaniment || ALL_VALUE}
            onValueChange={(val) => {
              navigate({ accompaniment: val === ALL_VALUE ? undefined : val })
              if (!compact) setSheetOpen(false)
            }}
          >
            <SelectTrigger className={triggerClass} aria-label="Filter by accompaniment">
              <SelectValue placeholder="Any accomp." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Any accompaniment</SelectItem>
              {ACCOMPANIMENT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          {!compact && (
            <label className="mb-1 block text-xs font-medium text-slate-600">Difficulty</label>
          )}
          <Select
            value={filters.difficulty || ALL_VALUE}
            onValueChange={(val) => {
              navigate({ difficulty: val === ALL_VALUE ? undefined : val })
              if (!compact) setSheetOpen(false)
            }}
          >
            <SelectTrigger className={triggerClass} aria-label="Filter by difficulty">
              <SelectValue placeholder="Any difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Any difficulty</SelectItem>
              {DIFFICULTY_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={String(o.value)}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          {!compact && (
            <label className="mb-1 block text-xs font-medium text-slate-600">Duration</label>
          )}
          <Select
            value={filters.duration || ALL_VALUE}
            onValueChange={(val) => {
              navigate({ duration: val === ALL_VALUE ? undefined : val })
              if (!compact) setSheetOpen(false)
            }}
          >
            <SelectTrigger className={triggerClass} aria-label="Filter by duration">
              <SelectValue placeholder="Any duration" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_VALUE}>Any duration</SelectItem>
              {DURATION_BUCKETS.map((b) => (
                <SelectItem key={b.value} value={b.value}>
                  {b.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </>
    )
  }

  return (
    <section
      aria-label="Catalog search and filters"
      className="rounded-md border border-slate-200 bg-white p-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <form onSubmit={handleSearchSubmit} className="flex min-w-[220px] flex-1 items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search titles, alternate titles, composers…"
              aria-label="Search catalog"
              className="h-8 bg-slate-50/70 pl-8 pr-7 text-xs sm:text-sm"
            />
            {searchValue && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" size="sm" className="h-8 px-3 text-xs">
            Search
          </Button>
        </form>

        <div className="flex items-center gap-1.5">
          <Select
            value={filters.sort || 'rating'}
            onValueChange={(val) => navigate({ sort: val })}
          >
            <SelectTrigger className="h-8 w-[165px] bg-white text-xs" aria-label="Sort catalog">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={String(filters.perPage === 50 ? 50 : 25)}
            onValueChange={(val) => navigate({ perPage: Number(val) })}
          >
            <SelectTrigger className="hidden h-8 w-[92px] bg-white text-xs sm:flex" aria-label="Rows per page">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PER_PAGE_OPTIONS.map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n} / page
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 px-2.5 text-xs md:hidden"
              >
                <SlidersHorizontal className="size-3.5" />
                Filters
                {activeCount > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {activeCount}
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[340px]">
              <SheetHeader>
                <SheetTitle>Filter Repertoire</SheetTitle>
                <SheetDescription>
                  Narrow the catalog by period, genre, language, voicing, and duration.
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-3 overflow-y-auto px-4 py-2">
                {renderFacetSelects(false)}
              </div>
              <SheetFooter className="border-t border-slate-200 pt-3">
                {activeCount > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchValue('')
                      setSheetOpen(false)
                      router.push('/catalog')
                    }}
                  >
                    <RotateCcw className="size-3.5" />
                    Reset all filters
                  </Button>
                )}
              </SheetFooter>
            </SheetContent>
          </Sheet>

          {activeCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              asChild
              className="hidden h-8 gap-1 px-2 text-xs text-slate-600 md:inline-flex"
            >
              <Link href="/catalog">
                <RotateCcw className="size-3" />
                Reset
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="mt-2.5 hidden grid-cols-4 gap-2 border-t border-slate-100 pt-2.5 md:grid lg:grid-cols-7">
        {renderFacetSelects(true)}
      </div>

      {activeChips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2">
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Active:
          </span>
          {activeChips.map((chip) => (
            <Link
              key={chip.key}
              href={chip.href}
              className="inline-flex items-center gap-1 rounded-sm border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              <span>{chip.label}</span>
              <X className="size-3 text-slate-400" />
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}
