import { Star } from 'lucide-react'

export function RatingStars({
  rating,
  count,
  size = 'sm',
}: {
  rating: number | null | undefined
  count?: number | null
  size?: 'sm' | 'md'
}) {
  const value = typeof rating === 'number' ? rating : 0
  const iconClass = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5'

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`${iconClass} ${
              n <= Math.round(value)
                ? 'fill-amber-500 text-amber-500'
                : 'fill-stone-200 text-stone-200'
            }`}
          />
        ))}
      </div>
      {value > 0 ? (
        <span className="text-xs font-semibold text-stone-800">{value.toFixed(1)}</span>
      ) : (
        <span className="text-xs text-stone-400">No ratings</span>
      )}
      {typeof count === 'number' && count > 0 && (
        <span className="text-xs text-stone-500">({count})</span>
      )}
    </div>
  )
}
