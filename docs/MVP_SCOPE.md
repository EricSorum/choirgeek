# MVP Scope: ChoirGeek Prototype

## Goal
Validate repertoire discovery, community reviews, and personal collections with real choral musicians—without building the full long-term platform upfront.

---

## Included in the Prototype (MVP)

### 1. Searchable & Filterable Catalog (`/catalog`)
- Full-text search across composition title, alternate titles, composer/arranger names, and text incipits/descriptions.
- Multi-facet filtering by:
  - **Voicing** (e.g., SATB, SSA, TTBB, Unison, Double Choir, etc.—derived from linked arrangements)
  - **Accompaniment** (A cappella, Piano, Organ, Orchestra/Chamber, etc.)
  - **Language**
  - **Genre / Category** (Motet, Madrigal, Folk Arrangement, Sacred Anthem, Contemporary Concert, etc.)
  - **Duration bucket** (e.g., < 3 min, 3–6 min, 6–12 min, 12+ min)
  - **Difficulty** (standardized 1–5 scale on arrangements/editions)
  - **Composer / Person**
- Sort options: Relevance, Highest Rated, Most Reviewed, Alphabetical, Recently Added.

### 2. Composition Detail Pages (`/works/[slug]`)
- Canonical work metadata: title, alternate titles, composers/lyricists/translators (linked to person pages), language, composition year/period, genre, text source, estimated duration, summary, and source provenance badge.
- **Arrangements & Editions table/cards** nested under the work: voicing, vocal forces, accompaniment, arranger/editor, publisher, difficulty, and legitimate external score/reference links (e.g., CPDL, publisher page, IMSLP).
- Aggregated community rating + rating breakdown.
- **Reviews section** showing reviewer perspective (`Conductor`, `Singer`, `Listener`), rating, optional structured quick-assessments (e.g., perceived difficulty), and written review.
- **Quick-save collection controls** (`Favorites`, `Want to Perform / Sing`, `Performed / Sung`, `Listening List`).

### 3. Person Pages (`/people/[slug]`)
- Name, alternate names, life dates (where known), and short bio/provenance.
- Tabbed or grouped list of works by role (Composer, Arranger, Lyricist/Text Author, Editor, Translator).

### 4. User Accounts & Basic Profiles
- Registration, login, and password reset.
- Public profile page (`/u/[username]`) displaying:
  - Primary musical role(s) (e.g., Conductor, Singer, Listener)
  - Personal collections/lists
  - Submitted ratings and reviews

### 5. Ratings, Reviews, and Personal Collections
- Authenticated users can:
  - Rate a composition (1–10 hearts) and optionally attach a specific arrangement/edition to their review.
  - Write, edit, and delete their own reviews with perspective tags.
  - Add/remove works to personal collection categories with optional personal notes.

### 6. Seeded Real-World Catalog + Admin Curation
- Open-data ingestion pipeline targeting **1,500–3,000 real compositions** (starting from CPDL/ChoralWiki + Wikidata) so discovery feels genuinely useful.
- Payload CMS Admin panel for curating works, merging duplicates, reviewing flagged metadata, and moderating user reviews.

---

## Explicitly Excluded from the Prototype (Post-MVP)
To ship and test quickly, the following are **out of scope** for v1:
- **Performance history logs & Ensemble profiles** (concert dates, venues, conductor credits) — schema will leave room for them, but UI/CRUD waits for Phase 2.
- **Embedded audio/video recording catalog** (beyond optional external links on composition/arrangement records if present in source data).
- **Automated concert program PDF/AI extraction** (à la ChoirTrends).
- **Discussion forums, threaded comments on reviews, or social follow feeds.**
- **Public crowdsourced catalog editing** — users can submit a lightweight "Suggest correction / missing work" form or admin review queue if needed, rather than building full wiki-style revision history in MVP.
- **Sheet-music PDF hosting, score annotation, or choir roster/library inventory management.**
- **Personalized ML/collaborative-filtering recommendations.**

---

## Validation Signals (How We Know the Prototype Works)
When tested with an initial group of conductors, singers, and listeners:
1. Users successfully narrow down unfamiliar repertoire using voicing/accompaniment/difficulty filters.
2. Users save works into personal collections (`Want to Perform`, `Favorites`, etc.).
3. A meaningful share of testers write at least one rating/review or ask to add a piece they know.
4. Testers understand and value the Composition vs. Arrangement distinction rather than finding it confusing.
