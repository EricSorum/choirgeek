import type { CollectionConfig } from 'payload'
import { isCuratorOrAdmin } from '@/lib/access'
import { slugify } from '@/lib/constants'
import { provenanceField } from './fields/provenance'

export const People: CollectionConfig = {
  slug: 'people',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'birthYear', 'deathYear', 'nationality'],
  },
  access: {
    read: () => true,
    create: isCuratorOrAdmin,
    update: isCuratorOrAdmin,
    delete: isCuratorOrAdmin,
  },
  hooks: {
    beforeValidate: [
      ({ data, operation }) => {
        if (!data) return data
        if (!data.slug && typeof data.name === 'string') {
          data.slug = slugify(data.name)
        }
        if (!data.sortName && typeof data.name === 'string' && operation === 'create') {
          const parts = data.name.trim().split(/\s+/)
          data.sortName =
            parts.length > 1 ? `${parts[parts.length - 1]}, ${parts.slice(0, -1).join(' ')}` : data.name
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
      index: true,
    },
    {
      name: 'sortName',
      type: 'text',
      index: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'alternateNames',
      type: 'array',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'birthYear',
          type: 'number',
        },
        {
          name: 'deathYear',
          type: 'number',
        },
        {
          name: 'nationality',
          type: 'text',
        },
      ],
    },
    {
      name: 'bio',
      type: 'textarea',
    },
    provenanceField(),
  ],
}
