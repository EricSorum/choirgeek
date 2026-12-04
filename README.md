# ChoirGeek Prototype (`choirgeek.com`)

Community-driven choral repertoire discovery and review platform built with **Next.js (App Router)**, **TypeScript**, **Payload CMS v3**, **PostgreSQL**, and **Tailwind CSS**.

## Planning Docs
- [Product Vision](docs/PRODUCT_VISION.md)
- [MVP Scope](docs/MVP_SCOPE.md)
- [Data Model](docs/DATA_MODEL.md)
- [Technical Decisions](docs/TECHNICAL_DECISIONS.md)
- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)

## Quick Start

1. **Use Node 24 LTS** (see `.nvmrc`):
   ```bash
   nvm use
   ```
2. **Start PostgreSQL**:
   ```bash
   docker compose up -d
   ```
3. **Configure environment**:
   ```bash
   cp .env.example .env
   ```
4. **Install dependencies**:
   ```bash
   pnpm install
   ```
5. **Seed the 25-work dev fixture + demo community accounts**:
   ```bash
   pnpm seed:fixture -- --with-demo-community
   ```
   Demo accounts created by `--with-demo-community`:
   - `director@choirgeek.local` / `Password123!` (Curator)
   - `singer@choirgeek.local` / `Password123!` (Member)
6. **Run the dev server**:
   ```bash
   pnpm dev
   ```
   - Public app: `http://localhost:3000`
   - Payload Admin: `http://localhost:3000/admin`

## Open-Data Ingestion Pipeline (1,500–3,000+ Works)
Generate normalized CSVs from CPDL and Wikidata into `data/import/`, then run the idempotent importer:
```bash
pnpm ingest:open-data -- --limit 1800
pnpm seed:import
```
