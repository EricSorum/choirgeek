import { Skeleton } from '@/components/ui/skeleton'

export default function CatalogLoading() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-2">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-4 w-40" />
      </div>

      <div className="mb-4 rounded-md border border-slate-200 bg-white p-3">
        <div className="flex gap-2">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-40" />
        </div>
        <div className="mt-2.5 hidden grid-cols-7 gap-2 pt-2.5 md:grid">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <div className="border-b border-slate-200 bg-slate-100/90 px-3 py-2.5">
          <Skeleton className="h-4 w-full" />
        </div>
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-3 py-2.5">
              <Skeleton className="h-4 w-6" />
              <Skeleton className="h-10 w-9" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="hidden h-4 w-36 md:block" />
              <Skeleton className="hidden h-4 w-24 md:block" />
              <Skeleton className="h-5 w-12" />
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}
