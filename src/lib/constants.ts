export const VOICING_OPTIONS = [
  { label: 'SATB', value: 'satb' },
  { label: 'SSA', value: 'ssa' },
  { label: 'SSAA', value: 'ssaa' },
  { label: 'TTBB', value: 'ttbb' },
  { label: 'SAB', value: 'sab' },
  { label: 'SA', value: 'sa' },
  { label: 'TB', value: 'tb' },
  { label: 'Unison', value: 'unison' },
  { label: 'Double Choir', value: 'double_choir' },
  { label: 'Mixed Divisi', value: 'mixed_divisi' },
  { label: 'Other', value: 'other' },
] as const

export const ACCOMPANIMENT_OPTIONS = [
  { label: 'A cappella', value: 'a_cappella' },
  { label: 'Piano', value: 'piano' },
  { label: 'Organ', value: 'organ' },
  { label: 'Keyboard', value: 'keyboard' },
  { label: 'Orchestra', value: 'orchestra' },
  { label: 'Chamber Ensemble', value: 'chamber' },
  { label: 'Percussion', value: 'percussion' },
  { label: 'Other', value: 'other' },
] as const

export const PERIOD_OPTIONS = [
  { label: 'Medieval', value: 'medieval' },
  { label: 'Renaissance', value: 'renaissance' },
  { label: 'Baroque', value: 'baroque' },
  { label: 'Classical', value: 'classical' },
  { label: 'Romantic', value: 'romantic' },
  { label: '20th Century', value: 'modern_20c' },
  { label: 'Contemporary (21st C.)', value: 'contemporary_21c' },
  { label: 'Traditional / Folk', value: 'traditional_folk' },
  { label: 'Unknown', value: 'unknown' },
] as const

export const DIFFICULTY_OPTIONS = [
  { label: '1 — Beginner / Unison–2pt', value: 1 },
  { label: '2 — Easy / Developing', value: 2 },
  { label: '3 — Intermediate', value: 3 },
  { label: '4 — Advanced', value: 4 },
  { label: '5 — Virtuosic / Professional', value: 5 },
] as const

export const PERSPECTIVE_OPTIONS = [
  { label: 'Conductor', value: 'conductor' },
  { label: 'Singer', value: 'singer' },
  { label: 'Listener', value: 'listener' },
  { label: 'Composer / Arranger', value: 'composer_arranger' },
] as const

export const SHELF_OPTIONS = [
  { label: 'Favorites', value: 'favorite' },
  { label: 'Want to Perform / Sing', value: 'want_to_perform' },
  { label: 'Performed / Sung', value: 'performed' },
  { label: 'Listening List', value: 'listening_list' },
] as const

export const COMPOSITION_CREDIT_ROLES = [
  { label: 'Composer', value: 'composer' },
  { label: 'Lyricist / Poet', value: 'lyricist' },
  { label: 'Translator', value: 'translator' },
  { label: 'Text Source', value: 'text_source' },
] as const

export const ARRANGEMENT_CREDIT_ROLES = [
  { label: 'Arranger', value: 'arranger' },
  { label: 'Editor', value: 'editor' },
  { label: 'Orchestrator', value: 'orchestrator' },
  { label: 'Translator', value: 'translator' },
] as const

export const CONFIDENCE_OPTIONS = [
  { label: 'Verified', value: 'verified' },
  { label: 'Sourced', value: 'sourced' },
  { label: 'Inferred (Automated)', value: 'inferred' },
  { label: 'Needs Review', value: 'needs_review' },
] as const

export const SCORE_ACCESS_OPTIONS = [
  { label: 'Free / Public Domain', value: 'free_public_domain' },
  { label: 'Publisher Purchase', value: 'publisher_purchase' },
  { label: 'Rental', value: 'rental' },
  { label: 'Reference / Info', value: 'reference' },
] as const

export const DURATION_BUCKETS = [
  { label: 'Under 3 min', value: 'short', maxSeconds: 179 },
  { label: '3–6 min', value: 'medium', minSeconds: 180, maxSeconds: 360 },
  { label: '6–12 min', value: 'extended', minSeconds: 361, maxSeconds: 720 },
  { label: '12+ min', value: 'major', minSeconds: 721 },
] as const

export type VoicingValue = (typeof VOICING_OPTIONS)[number]['value']
export type AccompanimentValue = (typeof ACCOMPANIMENT_OPTIONS)[number]['value']
export type PeriodValue = (typeof PERIOD_OPTIONS)[number]['value']
export type PerspectiveValue = (typeof PERSPECTIVE_OPTIONS)[number]['value']
export type ShelfValue = (typeof SHELF_OPTIONS)[number]['value']

export function labelFor<T extends readonly { label: string; value: string | number }[]>(
  options: T,
  value: string | number | null | undefined,
): string {
  if (value === null || value === undefined) return ''
  return options.find((o) => o.value === value)?.label ?? String(value)
}

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return '—'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  if (mins === 0) return `${secs}s`
  if (secs === 0) return `${mins} min`
  return `${mins}:${String(secs).padStart(2, '0')}`
}
