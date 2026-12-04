'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import {
  loginAction,
  registerAction,
  updateProfileAction,
  type ActionState,
} from '@/app/(frontend)/actions'
import { PERSPECTIVE_OPTIONS } from '@/lib/constants'
import type { User } from '@/payload-types'

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, action, isPending] = useActionState<ActionState, FormData>(loginAction, {})

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={nextPath} />
      <div>
        <label htmlFor="login-email" className="block text-xs font-medium text-stone-700">
          Email
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="login-password" className="block text-xs font-medium text-stone-700">
          Password
        </label>
        <input
          id="login-password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-amber-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60"
      >
        {isPending ? 'Signing in…' : 'Sign in'}
      </button>

      <p className="text-center text-xs text-stone-600">
        New to ChoirGeek?{' '}
        <Link href="/register" className="font-semibold text-amber-900 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  )
}

export function RegisterForm() {
  const [state, action, isPending] = useActionState<ActionState, FormData>(registerAction, {})

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="reg-displayName" className="block text-xs font-medium text-stone-700">
          Display Name *
        </label>
        <input
          id="reg-displayName"
          name="displayName"
          type="text"
          required
          placeholder="e.g. Elena Rostova"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-username" className="block text-xs font-medium text-stone-700">
          Username *
        </label>
        <input
          id="reg-username"
          name="username"
          type="text"
          required
          placeholder="e.g. elena_soprano"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-email" className="block text-xs font-medium text-stone-700">
          Email *
        </label>
        <input
          id="reg-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="reg-password" className="block text-xs font-medium text-stone-700">
          Password * (min 8 characters)
        </label>
        <input
          id="reg-password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-stone-700">
          How do you participate in choral music?
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PERSPECTIVE_OPTIONS.map((p) => (
            <label
              key={p.value}
              className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <input type="checkbox" name="perspectives" value={p.value} />
              <span>{p.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-lg bg-amber-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800 disabled:opacity-60"
      >
        {isPending ? 'Creating account…' : 'Create Account'}
      </button>

      <p className="text-center text-xs text-stone-600">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-amber-900 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  )
}

export function AccountProfileForm({ user }: { user: User }) {
  const [state, action, isPending] = useActionState<ActionState, FormData>(
    updateProfileAction,
    {},
  )
  const currentPerspectives = user.musicalPerspectives ?? []

  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="acc-displayName" className="block text-xs font-medium text-stone-700">
          Display Name *
        </label>
        <input
          id="acc-displayName"
          name="displayName"
          type="text"
          required
          defaultValue={user.displayName}
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="acc-location" className="block text-xs font-medium text-stone-700">
          Location (optional)
        </label>
        <input
          id="acc-location"
          name="location"
          type="text"
          defaultValue={user.location ?? ''}
          placeholder="e.g. Chicago, IL"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-stone-700">Musical Perspectives</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {PERSPECTIVE_OPTIONS.map((p) => (
            <label
              key={p.value}
              className="flex items-center gap-2 rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <input
                type="checkbox"
                name="perspectives"
                value={p.value}
                defaultChecked={currentPerspectives.includes(p.value)}
              />
              <span>{p.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="acc-bio" className="block text-xs font-medium text-stone-700">
          Bio (optional)
        </label>
        <textarea
          id="acc-bio"
          name="bio"
          rows={3}
          defaultValue={user.bio ?? ''}
          placeholder="Tell other musicians about your choir, voice part, or choral tastes…"
          className="mt-1 w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
        />
      </div>

      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          {state.success}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <Link
          href={`/u/${user.username}`}
          className="text-xs font-semibold text-amber-900 hover:underline"
        >
          View public profile →
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-amber-900 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
        >
          {isPending ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}
