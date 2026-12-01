# Data Model: ChoirGeek (`Payload CMS v3 + PostgreSQL`)

## Core Modeling Principles
1. **Composition vs. Arrangement/Edition:** An abstract musical work (`compositions`) is separate from its voicings, accompaniments, editions, and publishers (`arrangements`).
2. **Unified `people` Entity:** Composers, lyricists, translators, arrangers, and editors all live in `people`, linked via role-tagged credit entries rather than separate tables.
3. **Reviews vs. Performances:** `reviews` capture subjective opinions/evaluations (optionally tied to a specific arrangement and reviewer perspective). Future `performances` will model dated concert events separately.
4. **Provenance by Default:** Catalog records track where metadata came from (`sourceName`, `sourceExternalId`, `sourceUrl`, `confidenceStatus`) so public-domain imports and AI-normalized fields are never conflated with verified facts.

---

## Entity Relationship Overview

```mermaid
erDiagram
    PEOPLE ||--o{ COMPOSITION_CREDITS : "has role in"
    COMPOSITIONS ||--o{ COMPOSITION_CREDITS : "credited with"
    COMPOSITIONS ||--o{ ARRANGEMENTS : "realized as"
    PEOPLE ||--o{ ARRANGEMENT_CREDITS : "arranges/edits"
    ARRANGEMENTS ||--o{ ARRANGEMENT_CREDITS : "credited with"
    GENRES }o--o{ COMPOSITIONS : "categorizes"
    LANGUAGES }o--o{ COMPOSITIONS : "sung in"
    USERS ||--o{ REVIEWS : "writes"
    COMPOSITIONS ||--o{ REVIEWS : "receives"
    ARRANGEMENTS ||--o{ REVIEWS : "optionally targets"
    USERS ||--o{ COLLECTION_ITEMS : "saves"
    COMPOSITIONS ||--o{ COLLECTION_ITEMS : "saved in"
    ARRANGEMENTS ||--o{ COLLECTION_ITEMS : "optionally specifies"
```

---

## Payload Collections

### 1. `users` (Auth-Enabled)
Represents registered community members and curators.
- `email` (unique, auth)
- `username` (text, unique, indexed, URL slug for `/u/[username]`)
- `displayName` (text, required)
- `role` (select: `member | curator | admin`, default `member`) — authorization role
- `musicalPerspectives` (select hasMany: `conductor | singer | listener | composer_arranger`) — profile identity
- `bio` (textarea)
- `location` (text, optional)

### 2. `people`
Any individual (or historical attribution) connected to a composition or arrangement.
- `name` (text, required, e.g., `"Eric Whitacre"`)
- `sortName` (text, indexed, e.g., `"Whitacre, Eric"`)
- `slug` (text, unique, indexed)
- `alternateNames` (array of `{ name: text }`) — handles spelling variants (`"Tchaikovsky"` / `"Čajkovskij"`)
- `birthYear` (number, optional)
- `deathYear` (number, optional)
- `nationality` (text, optional)
- `bio` (textarea, optional)
- `provenance` (group: `sourceName`, `sourceExternalId`, `sourceUrl`, `confidenceStatus`, `importBatch`)

### 3. `compositions`
The canonical choral work, independent of voicing or publisher edition.
- `title` (text, required, indexed)
- `slug` (text, unique, indexed)
- `alternateTitles` (array of `{ title: text }`)
- `credits` (array of `{ person: relationship('people', required), role: select('composer' | 'lyricist' | 'translator' | 'text_source'), attributionNote: text }`)
  - *Why embedded array instead of a standalone join collection:* Payload's PostgreSQL adapter stores array items in a normalized child table (`compositions_credits`) with foreign keys, keeps admin editing inline on the Composition page, and allows querying `where: { 'credits.person': { equals: personId } }` on Person pages.
- `languages` (relationship `languages`, hasMany)
- `genres` (relationship `genres`, hasMany)
- `period` (select: `medieval | renaissance | baroque | classical | romantic | modern_20c | contemporary_21c | traditional_folk | unknown`)
- `compositionYear` (number, optional)
- `compositionYearDisplay` (text, optional, e.g., `"c. 1605"` or `"1992"`)
- `textIncipit` (text, optional — opening line of text)
- `textSource` (text, optional — e.g., `"Psalm 121"`, `"William Blake"`)
- `durationSeconds` (number, optional — typical work duration for filtering)
- `summary` (textarea, optional)
- `arrangements` (Payload `join` field -> `arrangements.composition`)
- **Hook-maintained filter & sort rollups** (updated automatically via Payload `afterChange` / `afterDelete` hooks on `arrangements` and `reviews`):
  - `voicingSummary` (select hasMany: cached distinct voicing codes from child arrangements for fast catalog facet queries)
  - `accompanimentSummary` (select hasMany: cached distinct accompaniment types from child arrangements)
  - `difficultyMin` / `difficultyMax` (number, 1–5)
  - `ratingAverage` (number, default `0`, indexed)
  - `ratingCount` (number, default `0`, indexed)
  - `reviewCount` (number, default `0`, indexed)
  - `searchText` (text, indexed — concatenated normalized title, alt titles, credit names, and incipit for fast `ILIKE` / `tsvector` search)
- `provenance` (group: `sourceName`, `sourceExternalId`, `sourceUrl`, `confidenceStatus`, `importBatch`)

### 4. `arrangements`
Specific voicings, editions, or published realizations of a parent `composition`.
- `composition` (relationship `compositions`, required, indexed)
- `editionTitle` (text, optional — e.g., `"SSAA Version"` or `"Oxford Choral Classics Edition"`; defaults to parent title + voicing in UI)
- `slug` (text, unique, indexed)
- `credits` (array of `{ person: relationship('people', required), role: select('arranger' | 'editor' | 'orchestrator' | 'translator') }`)
- `voicingCategory` (select, required, indexed: `satb | ssa | ssaa | ttbb | sab | sa | tb | unison | double_choir | mixed_divisi | other`)
- `vocalForces` (text, optional — exact scoring e.g. `"SSAATTBB + S solo"`)
- `accompaniment` (select, required, indexed: `a_cappella | piano | organ | keyboard | orchestra | chamber | percussion | other`)
- `instrumentationDetail` (text, optional — e.g., `"Piano, cello, and marimba"`)
- `publisher` (text, optional)
- `catalogNumber` (text, optional — e.g., publisher SKU or CPDL ID)
- `publicationYear` (number, optional)
- `difficulty` (number, 1–5 scale, optional, indexed):
  - `1` Beginner / Unison-2pt
  - `2` Easy / Developing
  - `3` Intermediate
  - `4` Advanced
  - `5` Virtuosic / Professional
- `durationSecondsOverride` (number, optional)
- `scoreLinks` (array of `{ label: text, url: text, accessType: select('free_public_domain' | 'publisher_purchase' | 'rental' | 'reference') }`)
- `provenance` (group: `sourceName`, `sourceExternalId`, `sourceUrl`, `confidenceStatus`, `importBatch`)

### 5. Taxonomy Collections (`languages`, `genres`)
Small controlled-vocabulary collections so catalog filters stay consistent while curators can expand terms without code changes.
- `languages`: `name` (`"Latin"`, `"English"`, `"German"`, ...), `code` (ISO 639, optional), `slug`
- `genres`: `name` (`"Motet"`, `"Madrigal"`, `"Sacred Anthem"`, `"Folk Arrangement"`, `"Spiritual"`, `"Mass / Liturgical"`, `"Contemporary Concert"`, ...), `slug`, `description`

### 6. `reviews`
Community ratings and written evaluations.
- `user` (relationship `users`, required, indexed)
- `composition` (relationship `compositions`, required, indexed)
- `arrangement` (relationship `arrangements`, optional, indexed — must belong to `composition` if set, validated in `beforeValidate` hook)
- `rating` (number, integer 1–5, required)
- `perspective` (select, required: `conductor | singer | listener | composer_arranger`)
- `perceivedDifficulty` (number, integer 1–5, optional)
- `title` (text, optional)
- `body` (textarea, optional — allows rating-only or rating + written review to lower contribution friction)
- `status` (select: `published | hidden`, default `published`)
- **Constraint:** Enforce unique `(user, composition)` in MVP via `beforeValidate` hook + PostgreSQL unique index so each user has one active rating/review per composition (editable anytime).

### 7. `collection-items`
Personal shelves/lists per user and composition.
- `user` (relationship `users`, required, indexed)
- `composition` (relationship `compositions`, required, indexed)
- `arrangement` (relationship `arrangements`, optional)
- `shelves` (select hasMany, required: `favorite | want_to_perform | performed | listening_list`)
- `notes` (textarea, optional — private or public personal note)
- **Constraint:** Unique `(user, composition)` enforced via hook + PostgreSQL unique index so toggling shelves updates a single item cleanly.

---

## Controlled Metadata & Provenance
`confidenceStatus` enum across `people`, `compositions`, `arrangements`:
- `verified` — Manually reviewed by a curator against authoritative score/source.
- `sourced` — Imported directly from a structured external source (e.g., CPDL, Wikidata) with source URL/ID preserved.
- `inferred` — Normalized or deduced automatically (e.g., AI-extracted duration/difficulty/voicing normalization); flagged in admin for optional verification.
- `needs_review` — Flagged for duplicate check or missing core metadata.

---

## Phase 2 Readiness (Deferred Entities)
When ready after MVP validation, the following collections attach cleanly without altering existing tables:
- `ensembles`: linked to `users` (members/managers)
- `performances`: linked to `compositions`, `arrangements`, `ensembles`, `people` (conductor), and `users` (submitter)
- `recordings`: linked to `compositions`, `arrangements`, `performances`, and external media URLs
