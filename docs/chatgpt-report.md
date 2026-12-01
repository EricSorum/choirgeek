# Project Brief: Community-Driven Choral Music Database

**Purpose:** Bring Gemini up to speed on the product concept, prior research, technical discussions, and proposed next steps for building an initial prototype.

**Status:** Early planning and prototyping. The product concept is established, but the technical architecture, detailed schema, and final MVP scope have not yet been formally decided.

---

## 1. Product Vision

The idea is to build a community-driven database and discovery platform for choral music, somewhat analogous to **BoardGameGeek, but for choral repertoire**.

The central concept is a shared, structured catalog of choral compositions where musicians, conductors, singers, composers, and enthusiasts can:

- Discover unfamiliar choral compositions.
- Search and filter repertoire using meaningful musical criteria.
- Read and write reviews of individual works.
- Rate and discuss compositions.
- Share recordings and performances.
- Record which works their ensembles have performed.
- Maintain personal collections, favorites, and wish lists.
- Discover repertoire through other people's recommendations and performance histories.

The broader ambition is a kind of **social encyclopedia of choral music**: a resource that combines structured musical metadata with the accumulated knowledge and experiences of the choral community.

The closest conceptual combination might be:

- **BoardGameGeek:** Structured entries, user contributions, ratings, reviews, and community knowledge.
- **Goodreads:** Personal collections, reviews, recommendations, and discovery.
- **MusicBrainz:** An interconnected catalog of works, people, and related musical information.

The platform should be useful to both people who actively perform choral music and people who simply enjoy listening to it.

### The underlying problem

Information about choral repertoire is fragmented across:

- Publisher catalogs.
- Public-domain score libraries.
- Professional organizations.
- Composer and ensemble websites.
- YouTube and other recording platforms.
- Concert programs.
- Facebook groups and informal professional networks.
- Personal spreadsheets and institutional music libraries.

Finding a piece is not necessarily the hardest part. Evaluating whether it is appropriate, understanding what it sounds like, learning how difficult it is, and finding out how other ensembles have experienced it can be much harder.

The proposed platform would bring some of this information together.

---

## 2. Important Product Distinctions

A few distinctions are important to the design.

### Composition versus arrangement or edition

A composition should be distinct from its individual arrangements, editions, or published versions.

For example, a composition might have:
- An original SATB arrangement.
- An SSA arrangement.
- An arrangement for TTBB.
- An edition with piano accompaniment.
- A different edition from another publisher.

These should be connected rather than treated as entirely unrelated compositions.

### People and roles

People should be represented as individual entities with roles, rather than creating entirely separate entity types for composers, arrangers, lyricists, translators, editors, and so on.

A person might have several roles across different works.

### Reviews versus performance records

A review represents someone's opinion or experience of a composition.

A performance record represents an actual performance by an ensemble on a particular date.

These are different kinds of information and should not be conflated.

A performance record might include:
- Composition and arrangement.
- Ensemble.
- Conductor.
- Date.
- Venue.
- Recording, if available.
- Notes about the performance.

### Different perspectives

The platform could eventually accommodate different kinds of contributions:

- **Conductors:** Rehearsal difficulty, balance, tuning, musical challenges, suitability for particular ensembles.
- **Singers:** Vocal experience, range, difficulty, enjoyment.
- **Listeners:** Emotional response, musical character, overall impression.
- **Ensembles:** Performance histories and recordings.
- **Composers:** Background information and context about their works.

The goal is not to force everyone into the same kind of review.

---

## 3. Competitor and Adjacent-Product Research

Research has identified several products that overlap with portions of the proposed platform. The market is not empty, and the prototype should be designed with these existing products in mind.

### Legata
https://www.legatamusic.com/

One of the closest competitors.

- Shared repertoire catalog covering choir, orchestra, concert band, and other ensembles.
- Reviews and difficulty assessments.
- Ensemble libraries and inventory.
- Concert histories and program planning.
- Rehearsal observations and comments.
- Composer contributions and work information.

Legata is particularly important because it demonstrates that community-generated repertoire knowledge and ensemble-specific assessments are viable product concepts.

Potential distinction: a more choral-focused public community with broader participation from singers and listeners, rather than primarily an ensemble/director-oriented repertoire management platform.

### ChoirTrends
https://choirtrends.com/

A repertoire discovery and analytics platform.

- Uploads concert programs.
- Uses AI to extract works, composers, arrangers, and ensembles.
- Aggregates repertoire trends.
- Helps conductors discover what other ensembles are performing.

It addresses an important discovery problem: conductors often learn about repertoire by hearing other choirs perform it, but cannot attend every concert.

Potential distinction: ChoirTrends emphasizes program aggregation and trend discovery, whereas this project would emphasize individual composition pages, reviews, discussion, and accumulated community knowledge.

### Classical Music Index
https://www.classicalmusicindex.org/

A broader classical music catalog with some particularly relevant features:

- Compositions and people.
- Ensembles, including choirs.
- Concerts and venues.
- User contributions and corrections.
- Discussion boards.
- Ratings (currently disabled pending sufficient participation).

This is an interesting architectural and conceptual analogy. Its limited rating activity also illustrates the difficulty of achieving critical mass.

### ChoralLib
https://chorallib.com/

A relatively new, independently developed choral repertoire catalog.

- Search by voicing, duration, language, and accompaniment.
- International repertoire.
- User contributions.
- Multilingual information.

It addresses the fragmentation of choral repertoire information, but its initial catalog has been relatively sparse. Its development illustrates the importance of acquiring useful catalog data and attracting contributors.

### Musica International
https://www.musicanet.org/en/

A major established collaborative choral repertoire database.

- More than 200,000 records.
- Extensive bibliographic and musical metadata.
- International and multilingual coverage.
- Advanced search criteria.

This is a major existing resource for repertoire research. Its emphasis is more on structured bibliographic information and repertoire research than on a broad public social-review community.

### Other relevant products

- **choral.works** — https://choral.works/ — repertoire discovery and concert programming.
- **Choral Atlas** — https://choralatlas.com/ — AI-assisted repertoire discovery.
- **ScoreMus** — https://scoremus.org/ — score platform, choir management, and music discovery.
- **Sage Score** — https://www.sagescore.io/ — private ensemble music-library management.
- **ChoirDirector.app** — https://www.choirdirector.app/ — church choir repertoire and rehearsal management.
- **Sacred Score** — https://sacredscore.app/ — church music cataloging and planning.
- **Singerhood** — https://singerhood.com/ — singer-focused music discovery, practice, and choir management.
- **Institute for Composer Diversity** — https://www.composerdiversity.com/ — composer and repertoire discovery with a focus on historically underrepresented composers.
- **ChoralNet** — https://www.choralnet.org/ — professional choral community and discussion forums.
- **Project Encore** — https://projectencore.org/ — curated contemporary choral repertoire.
- **CPDL / ChoralWiki** — https://www.cpdl.org/ — public-domain choral scores and related information.
- **Hymnary** — https://hymnary.org/ — hymn and hymnal database.

### MusicLib and forScore

These were also examined as adjacent products.

**MusicLib** — https://musiclib.net/

Focuses on personal and institutional sheet-music library management:
- Cataloging and searching scores.
- PDF storage and OCR.
- Physical inventory and checkout.
- Shared libraries.
- Setlists and program planning.

**forScore** — https://forscore.co/

A mature digital sheet-music reader and performance workspace:
- PDF score organization.
- Annotation and bookmarks.
- Setlists.
- Page turning and performance tools.

Neither appears to focus on public, cross-ensemble repertoire discovery and community reviews.

The project should not attempt to recreate MusicLib's inventory management or forScore's score-reading and annotation capabilities. These products could eventually complement the platform.

### Competitive positioning

The opportunity is not simply to create another searchable catalog.

The distinctive proposition is to combine:
1. A structured, interconnected repertoire database.
2. Community-generated reviews and musical assessments.
3. Performance histories and recordings.
4. Personal collections and discovery tools.

However, there is not yet proof that enough people would regularly contribute reviews, performance records, and metadata to sustain such a platform.

**The prototype must test that assumption.**

---

## 4. Initial Data Model

The following is a proposed starting point, not a finalized schema.

### Core entities

**Composition**
- Title
- Alternate titles
- Composer relationships
- Text/lyricist relationships
- Composition date or period
- Language
- Genre/category
- Text or source
- Duration
- Description
- External identifiers
- Source references

**Arrangement / Edition**
- Parent composition
- Arranger
- Editor
- Voicing
- Vocal forces
- Accompaniment
- Publisher
- Publication date
- Difficulty
- Score availability or external link

**Person**
- Name
- Alternate names
- Birth/death dates, where known
- Biography
- Roles on individual works

**Ensemble**
- Name
- Location
- Ensemble type
- Optional profile and performance history

**Review**
- User
- Composition or possibly arrangement
- Rating
- Written review
- Review date
- Reviewer perspective, if useful

**Performance**
- Composition and arrangement
- Ensemble
- Conductor
- Date
- Venue
- Recording or video
- Notes

**Recording**
- Composition
- Performers
- Ensemble
- Conductor
- Recording date
- External media URL

**User collection**
- User
- Composition or arrangement
- Collection category (favorites, performed, want to perform, etc.)
- Notes and personal ratings

### Important modeling consideration

Do not assume that every field belongs at the composition level.

For example, voicing, publisher, and difficulty may be specific to an arrangement or edition. Duration may vary between performances. Reviews may need to distinguish a review of the composition from an evaluation of a particular arrangement.

The schema should accommodate these distinctions without becoming unnecessarily complicated for the MVP.

---

## 5. Initial Prototype Scope

The objective is to test whether people find the platform useful and whether they will participate.

Do not attempt to build the entire vision initially.

A reasonable first prototype would include:

1. A searchable catalog of choral compositions.
2. Filters for voicing, composer, language, genre, duration, accompaniment, and difficulty.
3. Individual composition pages with associated arrangements and metadata.
4. Composer/person pages.
5. User registration and basic profiles.
6. Ratings and written reviews.
7. Personal favorites or collections.

Performance histories, ensemble profiles, recordings, richer discussion, and recommendations can follow.

The prototype should have enough real repertoire to feel useful. A tiny database of 20 famous pieces would not adequately test discovery.

### Proposed initial content target

Approximately **3,000 compositions** is a reasonable initial target to investigate.

A possible range:
- 1,500–2,000 works for a more carefully curated first dataset.
- 3,000–5,000 works for a broader initial catalog.
- More than 10,000 only with a systematic data acquisition and validation pipeline.

These are planning targets, not verified counts of available records.

Potential sources:
- CPDL / ChoralWiki.
- Musica International.
- Institute for Composer Diversity.
- Project Encore.
- Publisher catalogs.
- Wikidata and other open bibliographic sources.

Source licensing and reuse conditions must be checked before importing or republishing data.

### CSV data acquisition idea

An initial data import could consist of several related CSV files:

1. `compositions.csv`
2. `arrangements.csv`
3. `people.csv`
4. Optionally, `composition_people.csv` or another relationship table if needed.

Records should include source URLs, external IDs, and data-confidence indicators where practical.

AI could help with:
- Normalizing titles and names.
- Reconciling alternate spellings.
- Identifying likely duplicates.
- Mapping publisher terminology to consistent categories.
- Extracting structured metadata from source records.

However, AI-generated metadata should not be treated as verified fact. The project should distinguish sourced information from uncertain or inferred information.

---

## 6. Technology Discussion

The earlier recommended stack was:

- **Next.js**
- **TypeScript**
- **Payload CMS**
- **PostgreSQL**
- **Tailwind CSS**

This is a recommendation, not a final decision.

### Why Payload CMS was suggested

Payload is TypeScript-first and can provide:
- Collection and relationship definitions.
- Generated administrative interfaces.
- Authentication and access control.
- Hooks and validation.
- APIs.
- TypeScript types.
- Direct server-side access through its Local API.

This could significantly reduce the amount of infrastructure that needs to be built manually.

PostgreSQL is a natural fit for the relational structure of the data.

### Other options previously considered

- **Drupal:** Still a credible choice, especially given the developer's experience with Drupal's Entity API, Views, taxonomy, permissions, comments, moderation, and JSON:API.
- **Directus:** Worth considering if the project benefits from designing the SQL schema directly and generating an admin/API layer around it.
- **Strapi:** Another headless CMS option.
- **Sanity:** Less obviously suited to the highly relational data model.
- **WordPress:** Would likely require substantial custom development for the core data model.

There is no final framework or CMS decision. Gemini should evaluate the options against the actual requirements rather than assume Payload is mandatory.

---

## 7. Development Approach and AI Assistance

The developer is a self-taught full-stack web developer with approximately two years of professional web development experience.

Relevant experience includes:
- JavaScript and TypeScript.
- React and Next.js.
- PHP and SQL.
- Drupal 8–10.
- WordPress.
- Git/GitHub.
- REST APIs and backend development.

The developer has not practiced spec-driven development extensively in over a year and wants to get a prototype moving quickly.

The current IDE being used for planning and development is **Google Antigravity**.

Cursor and Grok were previously discussed as AI-assisted development tools. The general conclusion was that current coding agents can handle a substantial portion of implementation, including:
- Project scaffolding.
- Data models and migrations.
- CRUD interfaces.
- Search and filtering.
- Authentication.
- Reviews and collections.
- Testing and debugging.
- UI refinement.

The developer should retain responsibility for architecture, product decisions, data integrity, and reviewing the generated code.

### Suggested lightweight spec-driven workflow

Avoid writing a massive specification before development.

Create a few concise project documents:

1. `PRODUCT_VISION.md` — Product goals, audience, and core problem.
2. `DATA_MODEL.md` — Entities, relationships, and modeling decisions.
3. `MVP_SCOPE.md` — Features included and explicitly excluded.
4. `TECHNICAL_DECISIONS.md` — Stack, conventions, architecture, and important tradeoffs.
5. `IMPLEMENTATION_PLAN.md` — Small, sequential development milestones.

Use the AI agent to propose plans before implementing substantial features. Build in small increments, verify each increment, and commit working code to Git regularly.

The AI should be encouraged to challenge unclear assumptions rather than silently invent requirements.

---

## 8. Key Product Risks and Questions

The most important risks are not necessarily technical.

### Cold-start problem

A community database is only useful if it has enough content and enough active participants.

People need a reason to contribute reviews and performance histories. A large catalog helps, but a catalog alone does not create a community.

### Contribution incentives

What would motivate a conductor, singer, or listener to write a review?

Would people prefer short structured assessments, written reviews, ratings, or some combination?

Could users contribute by importing concert programs or recording performance histories?

### Audience definition

Is the initial audience:
- Choral conductors?
- Church music directors?
- University and school choir directors?
- Professional singers?
- Amateur choir members?
- Choral music enthusiasts?

The platform may eventually serve all of these, but the initial experience should have a clear primary audience.

### Scope

Avoid becoming:
- A full score-reading application.
- An institutional music inventory system.
- A choir-management platform.
- A music marketplace.
- A general social network.

These are substantial products in their own right.

### Data quality

A poorly curated catalog could undermine credibility. Composition and arrangement distinctions, duplicate records, alternate titles, and inconsistent metadata need careful handling.

### Copyright and licensing

The platform should primarily catalog and link to legitimate scores and recordings. Do not assume that scores, lyrics, or recordings can be hosted or redistributed simply because they are accessible online.

---

## 9. Recommended Immediate Next Steps

The goal is to get a working prototype in front of potential users as quickly as reasonably possible.

Suggested sequence:

1. Refine the product vision and identify the primary initial audience.
2. Define the minimum viable composition/arrangement/person schema.
3. Select the CMS and database architecture.
4. Create a working application with a seeded catalog.
5. Build catalog browsing, search, filters, and composition detail pages.
6. Add user accounts, favorites, and reviews.
7. Populate enough representative repertoire to make the experience meaningful.
8. Show it to actual choral musicians and observe how they use it.
9. Test whether they return, save works, write reviews, and recommend it to others.

A successful prototype does not need every planned feature. It needs to demonstrate that people find value in the shared repertoire knowledge and that at least some of them are willing to contribute to it.

---

## 10. Guidance for Gemini

Treat this brief as project context, not as an immutable specification.

When assisting with development:

- Preserve the distinction between compositions and arrangements.
- Favor a coherent, relational data model.
- Avoid unnecessary infrastructure and premature complexity.
- Prefer a working, testable feature over elaborate planning.
- Ask for clarification when a product or data-model decision has meaningful consequences.
- Identify assumptions and uncertainties explicitly.
- Do not invent real composition metadata or treat unverified AI output as authoritative.
- Keep the initial prototype focused on repertoire discovery and community knowledge.
- Make architecture decisions that allow the project to grow without requiring a complete rewrite.

**The central question this project needs to answer is: Would a shared, community-maintained database of choral repertoire—with reviews, recordings, performance histories, and personal collections—be sufficiently useful that choral musicians would actually use it and contribute to it?**

That is what the prototype should be designed to test.