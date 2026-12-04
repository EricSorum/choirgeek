import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-10 text-sm text-stone-500 sm:flex-row sm:items-center sm:px-6">
        <div>
          <p className="font-semibold text-stone-800">ChoirGeek Prototype</p>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-stone-500">
            A community-driven choral repertoire encyclopedia. Bibliographic metadata &amp;
            legitimate outbound score links only—no copyrighted scores or audio are hosted here.
          </p>
        </div>
        <div className="flex flex-wrap gap-5 text-xs font-medium text-stone-600">
          <Link href="/catalog" className="hover:text-amber-900">
            Browse Catalog
          </Link>
          <Link href="/people" className="hover:text-amber-900">
            Composers &amp; People
          </Link>
          <Link href="/admin" className="hover:text-amber-900">
            Curator Admin
          </Link>
        </div>
      </div>
    </footer>
  )
}
