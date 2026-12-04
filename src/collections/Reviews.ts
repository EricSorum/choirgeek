import { ValidationError, type CollectionConfig } from 'payload'
import { hasRole, isAuthenticated, isOwnerOrCurator, publicPublishedReviews } from '@/lib/access'
import { PERSPECTIVE_OPTIONS } from '@/lib/constants'
import { extractId, recomputeCompositionRatingRollups } from '@/lib/rollups'

export const Reviews: CollectionConfig = {
  slug: 'reviews',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['composition', 'user', 'rating', 'perspective', 'status'],
  },
  access: {
    read: publicPublishedReviews,
    create: isAuthenticated,
    update: isOwnerOrCurator,
    delete: isOwnerOrCurator,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, originalDoc, req }) => {
        if (!data) return data

        if (req.user && (!hasRole(req.user, ['curator', 'admin']) || operation === 'create')) {
          if (!data.user || !hasRole(req.user, ['curator', 'admin'])) {
            data.user = req.user.id
          }
        }

        const userId = extractId(data.user ?? originalDoc?.user)
        const compositionId = extractId(data.composition ?? originalDoc?.composition)
        const arrangementId = extractId(data.arrangement ?? originalDoc?.arrangement)

        if (arrangementId !== null && compositionId !== null) {
          const arr = await req.payload.findByID({
            collection: 'arrangements',
            id: arrangementId,
            depth: 0,
            req,
          })
          if (extractId(arr.composition) !== compositionId) {
            throw new ValidationError({
              errors: [{ message: 'Selected arrangement does not belong to this composition.', path: 'arrangement' }],
            })
          }
        }

        if (userId !== null && compositionId !== null) {
          const existing = await req.payload.find({
            collection: 'reviews',
            where: {
              and: [
                { user: { equals: userId } },
                { composition: { equals: compositionId } },
              ],
            },
            limit: 1,
            depth: 0,
            req,
          })
          const conflict = existing.docs.find((d) => d.id !== originalDoc?.id)
          if (conflict) {
            throw new ValidationError({
              errors: [{ message: 'You have already reviewed this composition. Edit your existing review instead.', path: 'composition' }],
            })
          }
        }

        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, req }) => {
        const compId = extractId(doc.composition)
        const prevCompId = extractId(previousDoc?.composition)
        if (compId !== null) {
          await recomputeCompositionRatingRollups(req.payload, compId, req)
        }
        if (prevCompId !== null && prevCompId !== compId) {
          await recomputeCompositionRatingRollups(req.payload, prevCompId, req)
        }
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        const compId = extractId(doc.composition)
        if (compId !== null) {
          await recomputeCompositionRatingRollups(req.payload, compId, req)
        }
      },
    ],
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
    },
    {
      name: 'composition',
      type: 'relationship',
      relationTo: 'compositions',
      required: true,
      index: true,
    },
    {
      name: 'arrangement',
      type: 'relationship',
      relationTo: 'arrangements',
      index: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'rating',
          type: 'number',
          required: true,
          min: 1,
          max: 5,
        },
        {
          name: 'perspective',
          type: 'select',
          required: true,
          defaultValue: 'singer',
          options: [...PERSPECTIVE_OPTIONS],
        },
        {
          name: 'perceivedDifficulty',
          type: 'number',
          min: 1,
          max: 5,
        },
      ],
    },
    {
      name: 'title',
      type: 'text',
    },
    {
      name: 'body',
      type: 'textarea',
    },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'published',
      options: [
        { label: 'Published', value: 'published' },
        { label: 'Hidden', value: 'hidden' },
      ],
      access: {
        update: ({ req }) => hasRole(req.user, ['curator', 'admin']),
      },
    },
  ],
}
