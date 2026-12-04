'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { clearAuthCookie, getCurrentUser, setAuthCookie } from '@/lib/auth'
import { PERSPECTIVE_OPTIONS, SHELF_OPTIONS, type PerspectiveValue, type ShelfValue } from '@/lib/constants'
import { getPayloadClient } from '@/lib/payload'

export interface ActionState {
  error?: string
  success?: string
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const nextPath = String(formData.get('next') ?? '/catalog')

  if (!email || !password) {
    return { error: 'Email and password are required.' }
  }

  try {
    const payload = await getPayloadClient()
    const result = await payload.login({
      collection: 'users',
      data: { email, password },
    })
    if (!result.token) {
      return { error: 'Invalid credentials.' }
    }
    await setAuthCookie(result.token)
  } catch {
    return { error: 'Invalid email or password.' }
  }

  redirect(nextPath.startsWith('/') ? nextPath : '/catalog')
}

export async function registerAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const displayName = String(formData.get('displayName') ?? '').trim()
  const username = String(formData.get('username') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')
  const rawPerspectives = formData.getAll('perspectives').map(String)
  const validPerspectives = new Set<string>(PERSPECTIVE_OPTIONS.map((p) => p.value))
  const musicalPerspectives = rawPerspectives.filter((p): p is PerspectiveValue =>
    validPerspectives.has(p),
  )

  if (!displayName || !username || !email || password.length < 8) {
    return {
      error: 'Please fill all fields and use a password of at least 8 characters.',
    }
  }

  try {
    const payload = await getPayloadClient()
    await payload.create({
      collection: 'users',
      data: {
        displayName,
        username,
        email,
        password,
        role: 'member',
        musicalPerspectives,
      },
    })

    const loginRes = await payload.login({
      collection: 'users',
      data: { email, password },
    })
    if (loginRes.token) {
      await setAuthCookie(loginRes.token)
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to register account.'
    return { error: message }
  }

  redirect('/catalog')
}

export async function logoutAction() {
  await clearAuthCookie()
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { error: 'You must be signed in.' }

  const displayName = String(formData.get('displayName') ?? '').trim()
  const bio = String(formData.get('bio') ?? '').trim()
  const location = String(formData.get('location') ?? '').trim()
  const rawPerspectives = formData.getAll('perspectives').map(String)
  const validPerspectives = new Set<string>(PERSPECTIVE_OPTIONS.map((p) => p.value))
  const musicalPerspectives = rawPerspectives.filter((p): p is PerspectiveValue =>
    validPerspectives.has(p),
  )

  if (!displayName) {
    return { error: 'Display name is required.' }
  }

  try {
    const payload = await getPayloadClient()
    await payload.update({
      collection: 'users',
      id: user.id,
      user,
      overrideAccess: false,
      data: {
        displayName,
        bio,
        location,
        musicalPerspectives,
      },
    })
    revalidatePath('/account')
    revalidatePath(`/u/${user.username}`)
    return { success: 'Profile updated.' }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to update profile.' }
  }
}

export async function submitReviewAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Please sign in to post a review.' }

  const compositionId = Number(formData.get('compositionId'))
  const workSlug = String(formData.get('workSlug') ?? '')
  const arrangementRaw = String(formData.get('arrangementId') ?? '').trim()
  const arrangementId = arrangementRaw ? Number(arrangementRaw) : null
  const rating = Number(formData.get('rating'))
  const perspective = String(formData.get('perspective') ?? 'singer') as PerspectiveValue
  const perceivedDifficultyRaw = String(formData.get('perceivedDifficulty') ?? '').trim()
  const perceivedDifficulty = perceivedDifficultyRaw ? Number(perceivedDifficultyRaw) : null
  const title = String(formData.get('title') ?? '').trim()
  const body = String(formData.get('body') ?? '').trim()

  if (!Number.isFinite(compositionId) || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { error: 'Please select a star rating between 1 and 5.' }
  }

  try {
    const payload = await getPayloadClient()
    const existing = await payload.find({
      collection: 'reviews',
      where: {
        and: [
          { user: { equals: user.id } },
          { composition: { equals: compositionId } },
        ],
      },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    })

    const data = {
      composition: compositionId,
      arrangement: arrangementId,
      rating,
      perspective,
      perceivedDifficulty,
      title: title || undefined,
      body: body || undefined,
    }

    if (existing.docs[0]) {
      await payload.update({
        collection: 'reviews',
        id: existing.docs[0].id,
        data,
        user,
        overrideAccess: false,
      })
    } else {
      await payload.create({
        collection: 'reviews',
        data: {
          ...data,
          user: user.id,
          status: 'published',
        },
        user,
        overrideAccess: false,
      })
    }

    if (workSlug) revalidatePath(`/works/${workSlug}`)
    revalidatePath('/catalog')
    revalidatePath(`/u/${user.username}`)
    return { success: existing.docs[0] ? 'Review updated.' : 'Review published.' }
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Unable to save review.' }
  }
}

export async function deleteReviewAction(reviewId: number, workSlug: string) {
  const user = await getCurrentUser()
  if (!user) return

  const payload = await getPayloadClient()
  await payload.delete({
    collection: 'reviews',
    id: reviewId,
    user,
    overrideAccess: false,
  })
  revalidatePath(`/works/${workSlug}`)
  revalidatePath('/catalog')
  revalidatePath(`/u/${user.username}`)
}

export async function toggleShelfAction(formData: FormData): Promise<{
  error?: string
  shelves?: ShelfValue[]
}> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Sign in required' }

  const compositionId = Number(formData.get('compositionId'))
  const workSlug = String(formData.get('workSlug') ?? '')
  const shelf = String(formData.get('shelf') ?? '') as ShelfValue
  const validShelves = new Set<string>(SHELF_OPTIONS.map((s) => s.value))
  if (!Number.isFinite(compositionId) || !validShelves.has(shelf)) {
    return { error: 'Invalid shelf request' }
  }

  const payload = await getPayloadClient()
  const existing = await payload.find({
    collection: 'collection-items',
    where: {
      and: [
        { user: { equals: user.id } },
        { composition: { equals: compositionId } },
      ],
    },
    limit: 1,
    depth: 0,
    user,
    overrideAccess: false,
  })

  let nextShelves: ShelfValue[] = []
  const item = existing.docs[0]

  if (item) {
    const current = (item.shelves ?? []) as ShelfValue[]
    if (current.includes(shelf)) {
      nextShelves = current.filter((s) => s !== shelf)
    } else {
      nextShelves = [...current, shelf]
    }

    if (nextShelves.length === 0 && !item.notes) {
      await payload.delete({
        collection: 'collection-items',
        id: item.id,
        user,
        overrideAccess: false,
      })
    } else if (nextShelves.length === 0) {
      await payload.delete({
        collection: 'collection-items',
        id: item.id,
        user,
        overrideAccess: false,
      })
    } else {
      await payload.update({
        collection: 'collection-items',
        id: item.id,
        data: { shelves: nextShelves },
        user,
        overrideAccess: false,
      })
    }
  } else {
    nextShelves = [shelf]
    await payload.create({
      collection: 'collection-items',
      data: {
        user: user.id,
        composition: compositionId,
        shelves: nextShelves,
      },
      user,
      overrideAccess: false,
    })
  }

  if (workSlug) revalidatePath(`/works/${workSlug}`)
  revalidatePath(`/u/${user.username}`)
  return { shelves: nextShelves }
}

export async function saveShelfNoteAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser()
  if (!user) return { error: 'Sign in required.' }

  const compositionId = Number(formData.get('compositionId'))
  const workSlug = String(formData.get('workSlug') ?? '')
  const notes = String(formData.get('notes') ?? '').trim()

  const payload = await getPayloadClient()
  const existing = await payload.find({
    collection: 'collection-items',
    where: {
      and: [
        { user: { equals: user.id } },
        { composition: { equals: compositionId } },
      ],
    },
    limit: 1,
    depth: 0,
    user,
    overrideAccess: false,
  })

  if (!existing.docs[0]) {
    await payload.create({
      collection: 'collection-items',
      data: {
        user: user.id,
        composition: compositionId,
        shelves: ['want_to_perform'],
        notes,
      },
      user,
      overrideAccess: false,
    })
  } else {
    await payload.update({
      collection: 'collection-items',
      id: existing.docs[0].id,
      data: { notes },
      user,
      overrideAccess: false,
    })
  }

  if (workSlug) revalidatePath(`/works/${workSlug}`)
  revalidatePath(`/u/${user.username}`)
  return { success: 'Note saved.' }
}
