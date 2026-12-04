'use client'

import Link from 'next/link'
import { useActionState, useState, useTransition } from 'react'
import { Bookmark, Check, Heart, Headphones, NotebookPen } from 'lucide-react'
import {
  saveShelfNoteAction,
  toggleShelfAction,
  type ActionState,
} from '@/app/(frontend)/actions'
import { SHELF_OPTIONS, type ShelfValue } from '@/lib/constants'

const SHELF_ICONS: Record<ShelfValue, typeof Heart> = {
  favorite: Heart,
  want_to_perform: Bookmark,
  performed: Check,
  listening_list: Headphones,
}

export function ShelfSelector({
  compositionId,
  workSlug,
  initialShelves,
  initialNotes,
  isLoggedIn,
}: {
  compositionId: number | string
  workSlug: string
  initialShelves: ShelfValue[]
  initialNotes: string
  isLoggedIn: boolean
}) {
  const [shelves, setShelves] = useState<ShelfValue[]>(initialShelves)
  const [showNotes, setShowNotes] = useState(Boolean(initialNotes))
  const [isPending, startTransition] = useTransition()
  const [noteState, noteAction, notePending] = useActionState<ActionState, FormData>(
    saveShelfNoteAction,
    {},
  )

  if (!isLoggedIn) {
    return (
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-stone-700">
            Save this piece to your personal lists (Favorites, Want to Perform, Performed, Listening List).
          </p>
          <Link
            href={`/login?next=/works/${workSlug}`}
            className="rounded-lg bg-amber-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Sign in to save
          </Link>
        </div>
      </div>
    )
  }

  function handleToggle(shelf: ShelfValue) {
    const prev = shelves
    const optimistic = prev.includes(shelf)
      ? prev.filter((s) => s !== shelf)
      : [...prev, shelf]
    setShelves(optimistic)

    startTransition(async () => {
      const fd = new FormData()
      fd.set('compositionId', String(compositionId))
      fd.set('workSlug', workSlug)
      fd.set('shelf', shelf)
      const res = await toggleShelfAction(fd)
      if (res.shelves) {
        setShelves(res.shelves)
      } else if (res.error) {
        setShelves(prev)
      }
    })
  }

  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Your Personal Lists
        </span>
        <button
          type="button"
          onClick={() => setShowNotes((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-amber-900"
        >
          <NotebookPen className="h-3.5 w-3.5" />
          {showNotes ? 'Hide note' : 'Add personal note'}
        </button>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {SHELF_OPTIONS.map((option) => {
          const active = shelves.includes(option.value)
          const Icon = SHELF_ICONS[option.value]
          return (
            <button
              key={option.value}
              type="button"
              disabled={isPending}
              onClick={() => handleToggle(option.value)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? 'border-amber-900 bg-amber-900 text-white'
                  : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-amber-800/50 hover:bg-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {option.label}
            </button>
          )
        })}
      </div>

      {showNotes && (
        <form action={noteAction} className="mt-3 space-y-2 border-t border-stone-100 pt-3">
          <input type="hidden" name="compositionId" value={compositionId} />
          <input type="hidden" name="workSlug" value={workSlug} />
          <textarea
            name="notes"
            rows={2}
            defaultValue={initialNotes}
            placeholder="Rehearsal ideas, concert season, vocal range notes…"
            className="w-full rounded-lg border border-stone-200 px-3 py-2 text-sm focus:border-amber-800 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-stone-500">
              {noteState.error && <span className="text-red-700">{noteState.error}</span>}
              {noteState.success && <span className="text-emerald-700">{noteState.success}</span>}
            </span>
            <button
              type="submit"
              disabled={notePending}
              className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60"
            >
              {notePending ? 'Saving…' : 'Save Note'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
