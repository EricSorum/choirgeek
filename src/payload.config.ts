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
  secret: process.env.PAYLOAD_SECRET || 'dev-secret-change-me',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
  }),
  sharp,
})
