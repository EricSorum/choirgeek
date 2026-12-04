import type { CollectionConfig } from 'payload'
import { adminOnlyField, hasRole, isAdmin, isSelfOrAdmin } from '@/lib/access'
import { PERSPECTIVE_OPTIONS, slugify } from '@/lib/constants'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'displayName',
    defaultColumns: ['displayName', 'username', 'email', 'role'],
  },
  access: {
    read: isSelfOrAdmin,
    create: () => true,
    update: isSelfOrAdmin,
    delete: isAdmin,
    admin: ({ req }) => hasRole(req.user, ['curator', 'admin']),
  },
  hooks: {
    beforeValidate: [
      ({ data, operation, req }) => {
        if (!data) return data
        if (operation === 'create' && !hasRole(req.user, ['admin'])) {
          data.role = 'member'
        }
        if (typeof data.username === 'string') {
          data.username = data.username
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-_]+/g, '-')
            .replace(/^[-_]+|[-_]+$/g, '')
        } else if (operation === 'create' && typeof data.displayName === 'string') {
          data.username = slugify(data.displayName)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'username',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      validate: (value: string | null | undefined) => {
        if (!value || value.length < 2) return 'Username must be at least 2 characters.'
        if (!/^[a-z0-9][a-z0-9-_]{1,38}$/.test(value)) {
          return 'Username must use lowercase letters, numbers, hyphens, or underscores.'
        }
        return true
      },
    },
    {
      name: 'displayName',
      type: 'text',
      required: true,
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'member',
      saveToJWT: true,
      options: [
        { label: 'Member', value: 'member' },
        { label: 'Curator', value: 'curator' },
        { label: 'Admin', value: 'admin' },
      ],
      access: {
        create: adminOnlyField,
        update: adminOnlyField,
      },
    },
    {
      name: 'musicalPerspectives',
      type: 'select',
      hasMany: true,
      options: [...PERSPECTIVE_OPTIONS],
    },
    {
      name: 'bio',
      type: 'textarea',
    },
    {
      name: 'location',
      type: 'text',
    },
  ],
}
