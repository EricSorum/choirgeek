import type { CollectionConfig } from 'payload'
import { isCuratorOrAdmin } from '@/lib/access'
import {
  ACCOMPANIMENT_OPTIONS,
  COMPOSITION_CREDIT_ROLES,
  PERIOD_OPTIONS,
  VOICING_OPTIONS,
  slugify,
} from '@/lib/constants'
import { extractId } from '@/lib/rollups'
import { provenanceField } from './fields/provenance'

export const Compositions: CollectionConfig = {
  slug: 'compositions',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'period', 'ratingAverage', 'ratingCount'],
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
        if (!data) return data
        if (!data.slug && typeof data.title === 'string') {
          data.slug = slugify(data.title)
        }
        return data
      },
    ],
    beforeChange: [
      async ({ data, req, context }) => {
        if (!data || context?.skipRollup) return data

        const parts: string[] = []
        if (typeof data.title === 'string') parts.push(data.title)
        if (Array.isArray(data.alternateTitles)) {
          for (const item of data.alternateTitles) {
            if (item && typeof item.title === 'string') parts.push(item.title)
          }
        }
        if (typeof data.textIncipit === 'string') parts.push(data.textIncipit)
        if (typeof data.textSource === 'string') parts.push(data.textSource)

        const personIds: Array<number | string> = []
        if (Array.isArray(data.credits)) {
          for (const credit of data.credits) {
            const id = extractId(credit?.person)
            if (id !== null) personIds.push(id)
          }
        }

        if (personIds.length > 0) {
          const peopleRes = await req.payload.find({
            collection: 'people',
            where: { id: { in: personIds } },
            limit: personIds.length,
            depth: 0,
            req,
          })
          for (const person of peopleRes.docs) {
            if (person.name) parts.push(person.name)
            if (Array.isArray(person.alternateNames)) {
              for (const alt of person.alternateNames) {
                if (alt?.name) parts.push(alt.name)
              }
            }
          }
        }

        data.searchText = parts
          .map((p) =>
            p
              .normalize('NFKD')
              .replace(/[\u0300-\u036f]/g, '')
              .trim()
              .toLowerCase(),
          )
          .filter(Boolean)
          .join(' | ')

        return data
      },
    ],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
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
      name: 'alternateTitles',
      type: 'array',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'credits',
      type: 'array',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'person',
              type: 'relationship',
              relationTo: 'people',
              required: true,
              index: true,
            },
            {
              name: 'role',
              type: 'select',
              required: true,
              defaultValue: 'composer',
              options: [...COMPOSITION_CREDIT_ROLES],
            },
            {
              name: 'attributionNote',
              type: 'text',
            },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'languages',
          type: 'relationship',
          relationTo: 'languages',
          hasMany: true,
        },
        {
          name: 'genres',
          type: 'relationship',
          relationTo: 'genres',
          hasMany: true,
        },
        {
          name: 'period',
          type: 'select',
          defaultValue: 'unknown',
          options: [...PERIOD_OPTIONS],
          index: true,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'compositionYear',
          type: 'number',
          index: true,
        },
        {
          name: 'compositionYearDisplay',
          type: 'text',
          admin: {
            placeholder: 'e.g. c. 1605 or 2000',
          },
        },
        {
          name: 'durationSeconds',
          type: 'number',
          index: true,
          admin: {
            description: 'Typical duration in seconds',
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'textIncipit',
          type: 'text',
        },
        {
          name: 'textSource',
          type: 'text',
        },
      ],
    },
    {
      name: 'summary',
      type: 'textarea',
    },
    {
      name: 'arrangements',
      type: 'join',
      collection: 'arrangements',
      on: 'composition',
    },
    {
      name: 'voicingSummary',
      type: 'select',
      hasMany: true,
      options: [...VOICING_OPTIONS],
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'accompanimentSummary',
      type: 'select',
      hasMany: true,
      options: [...ACCOMPANIMENT_OPTIONS],
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'difficultyMin',
      type: 'number',
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'difficultyMax',
      type: 'number',
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'ratingAverage',
      type: 'number',
      defaultValue: 0,
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'ratingCount',
      type: 'number',
      defaultValue: 0,
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'reviewCount',
      type: 'number',
      defaultValue: 0,
      index: true,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'searchText',
      type: 'text',
      index: true,
      admin: { readOnly: true, hidden: true },
    },
    provenanceField(),
  ],
}
