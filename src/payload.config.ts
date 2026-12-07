import path from 'path'
import { fileURLToPath } from 'url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { Arrangements } from './collections/Arrangements'
import { CollectionItems } from './collections/CollectionItems'
import { Compositions } from './collections/Compositions'
import { Genres } from './collections/Genres'
import { Languages } from './collections/Languages'
import { People } from './collections/People'
import { Reviews } from './collections/Reviews'
import { Users } from './collections/Users'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const rawDatabaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  process.env.POSTGRES_URL ||
  ''

if (!rawDatabaseUrl) {
  throw new Error('No database URL found. Please set DATABASE_URL, POSTGRES_URL_NON_POOLING, or POSTGRES_URL environment variable.')
}

const isLocalDb =
  rawDatabaseUrl.includes('127.0.0.1') || rawDatabaseUrl.includes('localhost')

function normalizeConnectionString(urlString: string): string {
  if (!urlString || isLocalDb) return urlString
  try {
    const parsed = new URL(urlString)
    // Remove sslmode/supa params so pg uses our explicit pool.ssl config without verify-full self-signed errors
    parsed.searchParams.delete('sslmode')
    parsed.searchParams.delete('supa')
    return parsed.toString()
  } catch {
    return urlString
  }
}

const connectionString = normalizeConnectionString(rawDatabaseUrl)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: '— ChoirGeek Admin',
    },
  },
  collections: [
    Users,
    People,
    Compositions,
    Arrangements,
    Languages,
    Genres,
    Reviews,
    CollectionItems,
  ],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET!,
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString,
      ssl: connectionString && !isLocalDb ? { rejectUnauthorized: false } : undefined,
      max: process.env.VERCEL ? 5 : 10,
    },
  }),
  sharp,
})
