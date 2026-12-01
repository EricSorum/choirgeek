# Technical Decisions: ChoirGeek Prototype

## 1. Core Stack
- **Framework:** Next.js (App Router) + TypeScript
- **CMS & Backend Layer:** Payload CMS v3 (embedded in Next.js App Router)
- **Database:** PostgreSQL (`@payloadcms/db-postgres`, Drizzle-backed)
- **Styling:** Tailwind CSS
- **Package Manager:** `pnpm` (observed `pnpm 12.10.1` in workspace; verify Node.js `>=20.9` / `22.x` LTS alignment with Payload v3)

### Rationale
Payload v3 runs natively inside Next.js App Router, giving us:
- Immediate Admin UI for catalog curation, duplicate cleanup, and review moderation.
- Relational PostgreSQL tables and migrations with TypeScript types generated from collection schemas.
- Server-side **Local API** (`getPayload`) for Server Components with zero extra network hops.
- Built-in authentication that we can pair with strict collection-level access control.

---

## 2. Application Architecture
- **Route Groups:**
  - `src/app/(frontend)/...` — Public discovery UI, catalog, work/person pages, user profiles, and auth flows.
  - `src/app/(payload)/...` — Payload Admin (`/admin`) and Payload API routes (`/api/...`).
- **Read Path:** Next.js Server Components query PostgreSQL via Payload's Local API (`overrideAccess: false` for user-scoped queries, public read for published catalog items).
- **Write Path (Community Actions):** Review submission and personal shelf toggles use Next.js Server Actions (or authenticated API routes) that resolve the current session user from Payload auth cookies and pass `user` + `overrideAccess: false` so collection access rules always hold.

---

## 3. Access Control Boundaries
| Collection | Public Read | Authenticated Member Write | Curator / Admin |
| :--- | :--- | :--- | :--- |
| `compositions`, `arrangements`, `people`, taxonomies | Yes | No (read-only in MVP) | Full CRUD |
| `reviews` | Yes (where `status = 'published'`) | Create; Update/Delete own only | Full CRUD + Moderation |
| `collection-items` | Yes on user profile (or optional privacy later) | Create/Update/Delete own only | Full CRUD |
| `users` | Public safe fields (`username`, `displayName`, `musicalPerspectives`, `bio`) | Update own profile fields (never `role`) | Full CRUD |

---

## 4. Search & Multi-Facet Catalog Filtering
- **URL-Driven State:** `/catalog` stores query and facets (`q`, `voicing`, `accompaniment`, `language`, `genre`, `difficulty`, `duration`, `sort`, `page`) in URL `searchParams` so links are shareable and SSR-friendly.
- **Database Indexing Strategy:**
  - Avoid external search infrastructure (Algolia/Meilisearch) in the prototype.
  - Maintain hook-updated summary fields on `compositions` (`voicingSummary`, `accompanimentSummary`, `difficultyMin`, `difficultyMax`, `ratingAverage`, `ratingCount`, `searchText`) so multi-facet catalog filtering executes cleanly against indexed `compositions` rows without expensive N+1 fan-outs.
  - Add PostgreSQL indexes (including trigram/full-text index via Drizzle migration if `ILIKE` becomes slow above 3,000 rows).

---

## 5. Open-Data Ingestion Pipeline (`1,500–3,000+ Works`)
To keep ingestion reproducible, inspectable, and safe to re-run:
1. **Stage 1 — Extract & Normalize (`scripts/ingest/`)**:
   - Pull public-domain / CC0 bibliographic data from **CPDL (ChoralWiki)** and **Wikidata** (SPARQL) into normalized CSVs under `data/import/`:
     - `people.csv`
     - `compositions.csv`
     - `arrangements.csv`
     - `composition_people.csv`
   - Deduplicate obvious title/composer collisions and map raw voicing strings (e.g., `"S.A.T.B."`, `"4-part mixed"`) to canonical `voicingCategory` enums.
   - Any automated/AI-assisted normalization must mark `confidenceStatus = 'inferred'` rather than `'sourced'` or `'verified'`.
2. **Stage 2 — Idempotent Import (`scripts/seed/`)**:
   - Reads the CSVs and upserts via Payload Local API keyed by `(sourceName, sourceExternalId)` and normalized slug fallback.
   - Safe to re-run without creating duplicate works or wiping community reviews.

---

## 6. Local Database & Deployment Strategy
- **Local Development:** Provide a `docker-compose.yml` running PostgreSQL 16 (and/or allow connecting to a hosted Postgres instance like Neon/Supabase via `DATABASE_URL` in `.env`, since `psql` is not currently installed locally).
- **Prototype Hosting:** Standard Next.js + Node deployment (e.g., Vercel or Railway/Fly) backed by managed PostgreSQL (Neon or Supabase).

---

## 7. Copyright & Licensing Guardrails
- **Metadata & Links Only:** Do not store or redistribute copyrighted sheet-music PDFs, full copyrighted lyric texts, or unauthorized recordings.
- External links (`scoreLinks`) explicitly distinguish public-domain repositories (`free_public_domain`, e.g., CPDL/IMSLP) from commercial publisher pages (`publisher_purchase` / `rental`).
