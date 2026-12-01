# Implementation Plan: ChoirGeek Prototype

Work proceeds in small, testable milestones. Each milestone ends with a verified build/check and a clean Git commit.

---

## Milestone 0: Project Scaffold & Database Setup
**Goal:** Working Next.js + Payload CMS v3 + PostgreSQL skeleton running locally.
- Initialize Next.js + TypeScript + Tailwind + Payload CMS v3 (`@payloadcms/db-postgres`).
- Add `docker-compose.yml` for local PostgreSQL 16 and `.env.example` (`DATABASE_URL`, `PAYLOAD_SECRET`).
- Configure route groups `(frontend)` and `(payload)`.
- **Verification:** App boots, `/admin` loads, initial Postgres schema migrates cleanly.

## Milestone 1: Core Schema, Access Control & Rollup Hooks
**Goal:** Relational data model implemented in Payload with automated rollups and security boundaries.
- Implement collections: `users`, `people`, `languages`, `genres`, `compositions`, `arrangements`, `reviews`, `collection-items`.
- Add validation and uniqueness enforcement:
  - `reviews.arrangement` must belong to `reviews.composition`.
  - One review per `(user, composition)`; one collection-item per `(user, composition)`.
- Add `afterChange` / `afterDelete` hooks to maintain `compositions` rollups (`voicingSummary`, `accompanimentSummary`, `difficultyMin/Max`, `ratingAverage`, `ratingCount`, `searchText`).
- Configure role-based access control (`member`, `curator`, `admin`).
- **Verification:** TypeScript types generate cleanly (`payload generate:types`), and admin CRUD works for linked compositions, arrangements, and people.

## Milestone 2: Idempotent CSV Importer & Dev Fixture
**Goal:** Repeatable CSV import pipeline tested on a small, rich sample dataset before scaling.
- Define CSV schemas (`people.csv`, `compositions.csv`, `arrangements.csv`, `composition_people.csv`).
- Build `scripts/import-catalog.ts` using Payload Local API with idempotent upserts by `(sourceName, sourceExternalId)`.
- Create a 25–30 work hand-verified dev fixture covering varied voicings (SATB, SSA, TTBB, Double Choir), multiple arrangements per composition, shared composers/arrangers, and public-domain links.
- **Verification:** Running the importer twice produces zero duplicates and populates all composition rollups accurately.

## Milestone 3: Public Catalog, Search & Detail Pages
**Goal:** End-to-end discovery experience for browsing, filtering, and inspecting works.
- Build landing page (`/`) with quick search, featured facets, and recently reviewed/popular works.
- Build `/catalog` with URL-synced search, multi-facet filters (voicing, accompaniment, language, genre, duration, difficulty), sorting, and pagination.
- Build `/works/[slug]` showing work metadata, provenance badge, linked people, arrangements/editions table with score links, and community rating summary.
- Build `/people/[slug]` showing bio/dates and works grouped by role (Composer, Arranger, Lyricist, etc.).
- **Verification:** All catalog filters, pagination, and work/person cross-links work cleanly on mobile and desktop.

## Milestone 4: User Accounts, Reviews & Personal Collections
**Goal:** Core community participation loops working end-to-end.
- Build registration, login, and account settings (`/login`, `/register`, `/account`).
- Implement perspective-tagged rating & review submission/editing on `/works/[slug]` (`Conductor`, `Singer`, `Listener`, `Composer/Arranger`).
- Implement one-click personal collection shelves (`Favorites`, `Want to Perform / Sing`, `Performed / Sung`, `Listening List`) + optional personal notes.
- Build public user profile (`/u/[username]`) displaying user's perspectives, saved shelves, and reviews.
- **Verification:** Integration/manual walkthrough confirms a new user can register, save works to shelves, post/edit a review, see ratings update on the composition page, and view their profile.

## Milestone 5: Open-Data Ingestion (1,500–3,000 Works)
**Goal:** Populate a realistic, high-signal catalog from open choral sources.
- Build extraction/normalization scripts for **CPDL (ChoralWiki)** and **Wikidata** into `data/import/*.csv`.
- Normalize voicing strings, languages, durations, and person names; deduplicate works and preserve provenance URLs + `confidenceStatus`.
- Run idempotent importer to populate **1,500–3,000 compositions** with linked arrangements and people.
- **Verification:** Spot-check random composition/person pages for metadata quality, test `/catalog` query latency under real row counts, and add Postgres indexes if needed.

## Milestone 6: Polish & User Testing Readiness
**Goal:** Prototype ready to put in front of choral conductors, singers, and listeners.
- Add lightweight "Report Metadata Issue / Suggest Work" feedback form (stored in Payload or linked issue) so testers can flag missing pieces or errors without public wiki editing.
- Audit accessibility, empty states, responsive layout, and error handling.
- Deploy prototype to staging URL with managed Postgres and run initial usability sessions.
