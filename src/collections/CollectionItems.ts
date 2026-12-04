import { ValidationError, type CollectionConfig } from 'payload'
import { hasRole, isAuthenticated, isOwnerOrCurator } from '@/lib/access'
import { SHELF_OPTIONS } from '@/lib/constants'
import { extractId } from '@/lib/rollups'

export const CollectionItems: CollectionConfig = {
  slug: 'collection-items',
  admin: {
    defaultColumns: ['user', 'composition', 'shelves'],
  },
  access: {
    read: () => true,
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
            collection: 'collection-items',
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
              errors: [{ message: 'Collection entry already exists for this composition.', path: 'composition' }],
            })
          }
        }

        return data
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
    },
    {
      name: 'shelves',
      type: 'select',
      hasMany: true,
      required: true,
      options: [...SHELF_OPTIONS],
    },
    {
      name: 'notes',
      type: 'textarea',
    },
  ],
}
