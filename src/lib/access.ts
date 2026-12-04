import type { Access, FieldAccess, Where } from 'payload'

type UserLike = {
  id?: string | number
  role?: string | null
} | null | undefined

export function hasRole(user: UserLike, roles: string[]): boolean {
  return Boolean(user?.role && roles.includes(user.role))
}

export const isAdmin: Access = ({ req }) => hasRole(req.user, ['admin'])

export const isCuratorOrAdmin: Access = ({ req }) =>
  hasRole(req.user, ['curator', 'admin'])

export const isAuthenticated: Access = ({ req }) => Boolean(req.user)

export const isOwnerOrCurator: Access = ({ req }) => {
  if (!req.user) return false
  if (hasRole(req.user, ['curator', 'admin'])) return true
  return {
    user: {
      equals: req.user.id,
    },
  }
}

export const isSelfOrAdmin: Access = ({ req }) => {
  if (!req.user) return false
  if (hasRole(req.user, ['admin'])) return true
  return {
    id: {
      equals: req.user.id,
    },
  }
}

export const publicPublishedReviews: Access = ({ req }) => {
  if (hasRole(req.user, ['curator', 'admin'])) return true
  if (req.user) {
    const query: Where = {
      or: [
        { status: { equals: 'published' } },
        { user: { equals: req.user.id } },
      ],
    }
    return query
  }
  return {
    status: {
      equals: 'published',
    },
  }
}

export const adminOnlyField: FieldAccess = ({ req }) => hasRole(req.user, ['admin'])
