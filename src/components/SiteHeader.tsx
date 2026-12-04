import Link from 'next/link'
import { Music2, Search, User as UserIcon } from 'lucide-react'
import { logoutAction } from '@/app/(frontend)/actions'
import type { User } from '@/payload-types'

export function SiteHeader({ user }: { user: User | null }) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 text-stone-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-900 text-amber-50">
              <Music2 className="h-4 w-4" />
            </span>
            <span className="text-lg font-bold tracking-tight">ChoirGeek</span>
          </Link>

          <nav className="hidden items-center gap-5 text-sm font-medium text-stone-600 sm:flex">
            <Link href="/catalog" className="transition hover:text-amber-900">
              Catalog
            </Link>
            <Link href="/people" className="transition hover:text-amber-900">
              Composers &amp; People
            </Link>
          </nav>
        </div>

        <form action="/catalog" method="get" className="order-3 w-full sm:order-2 sm:max-w-xs md:max-w-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              name="q"
              placeholder="Search titles, composers, texts…"
              className="w-full rounded-lg border border-stone-200 bg-stone-50 py-1.5 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-amber-800 focus:bg-white focus:outline-none"
            />
          </div>
        </form>

        <div className="order-2 flex items-center gap-3 text-sm sm:order-3">
          {user ? (
            <>
              <Link
                href={`/u/${user.username}`}
                className="flex items-center gap-1.5 rounded-lg border border-stone-200 px-3 py-1.5 font-medium text-stone-800 transition hover:bg-stone-50"
              >
                <UserIcon className="h-3.5 w-3.5 text-amber-900" />
                <span>@{user.username}</span>
              </Link>
              <Link
                href="/account"
                className="hidden text-stone-600 transition hover:text-amber-900 md:inline"
              >
                Account
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="text-stone-500 transition hover:text-stone-900"
                >
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="font-medium text-stone-700 transition hover:text-amber-900"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-amber-900 px-3.5 py-1.5 font-medium text-white transition hover:bg-amber-800"
              >
                Join
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
