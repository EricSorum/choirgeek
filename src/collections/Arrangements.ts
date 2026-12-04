import type { CollectionConfig } from 'payload'
import { isCuratorOrAdmin } from '@/lib/access'
import {
  ACCOMPANIMENT_OPTIONS,
  ARRANGEMENT_CREDIT_ROLES,
  SCORE_ACCESS_OPTIONS,
  VOICING_OPTIONS,
  labelFor,
  slugify,
} from '@/lib/constants'
import { extractId, recomputeCompositionArrangementRollups } from '@/lib/rollups'
import { provenanceField } from './fields/provenance'

export const Arrangements: CollectionConfig = {
  slug: 'arrangements',
  admin: {
    useAsTitle: 'editionTitle',
    defaultColumns: ['editionTitle', 'composition', 'voicingCategory', 'accompaniment', 'difficulty'],
  },
  access: {
    read: () => true,
    create: isCuratorOrAdmin,
    update: isCuratorOrAdmin,
    delete: isCuratorOrAdmin,
  },
  hooks: {
    beforeValidate: [
      async ({ data, req }) => {
        if (!data) return data
        const compId = extractId(data.composition)
        if (!data.slug) {
          const voicingPart = data.voicingCategory ?? 'edition'
          const titlePart =
            typeof data.editionTitle === 'string' && data.editionTitle.trim()
              ? data.editionTitle
              : compId
                ? `work-${compId}-${voicingPart}`
                : voicingPart
          const suffix = Math.random().toString(36).slice(2, 7)
          data.slug = `${slugify(titlePart)}-${suffix}`
        }
        if (!data.editionTitle && compId) {
          const comp = await req.payload.findByID({
            collection: 'compositions',
            id: compId,
            depth: 0,
            req,
          })
          const vLabel = labelFor(VOICING_OPTIONS, data.voicingCategory) || 'Edition'
          data.editionTitle = `${comp.title} (${vLabel})`
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const currentCompId = extractId(doc.composition)
        const prevCompId = extractId(previousDoc?.composition)
        if (currentCompId !== null) {
          await recomputeCompositionArrangementRollups(req.payload, currentCompId, req)
        }
        if (prevCompId !== null && prevCompId !== currentCompId) {
          await recomputeCompositionArrangementRollups(req.payload, prevCompId, req)
        }
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        const compId = extractId(doc.composition)
        if (compId !== null) {
          await recomputeCompositionArrangementRollups(req.payload, compId, req)
        }
      },
    ],
  },
  fields: [
    {
      name: 'composition',
      type: 'relationship',
      relationTo: 'compositions',
      required: true,
      index: true,
    },
    {
      name: 'editionTitle',
      type: 'text',
      admin: {
        description: 'Optional suffix or edition title; auto-filled from parent title + voicing if omitted.',
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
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
            },
            {
              name: 'role',
              type: 'select',
              required: true,
              defaultValue: 'arranger',
              options: [...ARRANGEMENT_CREDIT_ROLES],
            },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'voicingCategory',
          type: 'select',
          required: true,
          defaultValue: 'satb',
          options: [...VOICING_OPTIONS],
          index: true,
        },
        {
          name: 'vocalForces',
          type: 'text',
          admin: {
            placeholder: 'e.g. SSAATTBB + S solo',
          },
        },
        {
          name: 'accompaniment',
          type: 'select',
          required: true,
          defaultValue: 'a_cappella',
          options: [...ACCOMPANIMENT_OPTIONS],
          index: true,
        },
      ],
    },
    {
      name: 'instrumentationDetail',
      type: 'text',
    },
    {
      type: 'row',
      fields: [
        {
          name: 'publisher',
          type: 'text',
        },
        {
          name: 'catalogNumber',
          type: 'text',
        },
        {
          name: 'publicationYear',
          type: 'number',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'difficulty',
          type: 'number',
          min: 1,
          max: 5,
          index: true,
          admin: {
            description: '1 (Beginner) to 5 (Virtuosic / Professional)',
          },
        },
        {
          name: 'durationSecondsOverride',
          type: 'number',
        },
      ],
    },
    {
      name: 'scoreLinks',
      type: 'array',
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'label',
              type: 'text',
              required: true,
            },
            {
              name: 'url',
              type: 'text',
              required: true,
            },
            {
              name: 'accessType',
              type: 'select',
              required: true,
              defaultValue: 'free_public_domain',
              options: [...SCORE_ACCESS_OPTIONS],
            },
          ],
        },
      ],
    },
    provenanceField(),
  ],
}
