import type { CollectionConfig } from 'payload'
import { isCuratorOrAdmin } from '@/lib/access'
import { slugify } from '@/lib/constants'

export const Languages: CollectionConfig = {
  slug: 'languages',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'code', 'slug'],
  },
  access: {
    read: () => true,
    create: isCuratorOrAdmin,
    update: isCuratorOrAdmin,
    delete: isCuratorOrAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && !data.slug && typeof data.name === 'string') {
          data.slug = slugify(data.name)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'code',
      type: 'text',
      admin: {
        description: 'Optional ISO 639-1/2 language code (e.g., la, en, de).',
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
  ],
}
