/** Small pink count next to a link, hidden at zero */
export function CountBadge({ count, label }: { count: number; label: string }) {
  if (count <= 0) {
    return null
  }
  return (
    <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-pink px-1.5 text-xs font-semibold leading-none text-white" aria-label={label}>
      {count}
    </span>
  )
}
