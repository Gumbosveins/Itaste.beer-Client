import { useState } from 'react'
import { toast } from 'sonner'
import { OrderSheet } from './Ordering'
import { sameEntry, toggleMyList, useMyList, type NewListWine } from '../lib/myList'
import { useOfferIndex } from '../lib/offers'

interface MyListButtonProps {
  wine: NewListWine
  className?: string
}

/** "Add to my list" toggle for a wine; a wine a supplier sells asks how many and goes in the cart too */
export function MyListButton({ wine, className = '' }: MyListButtonProps) {
  const list = useMyList()
  const saved = list.some((w) => sameEntry(w, wine))
  const offers = useOfferIndex()
  const [ordering, setOrdering] = useState(false)
  // A blind pour stays a mystery, so it never goes in the cart with its name
  const orderable = !saved && !wine.blindRoom && offers.has(wine.id)

  const toggle = async () => {
    if (!(await toggleMyList(wine))) {
      toast.error('Could not save your list, try again')
      return
    }
    if (!saved) {
      toast.success(wine.blindRoom ? 'Saved. You will see which wine it is when the tasting ends.' : `${wine.name} is on your list`)
    }
  }

  return (
    <>
    <button
      type="button"
      aria-pressed={saved}
      onClick={() => (orderable ? setOrdering(true) : void toggle())}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${saved ? 'border-pink bg-pink text-white' : 'border-line bg-white text-ink hover:border-muted'} ${className}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
        <path d="M6 3h12v18l-6-4-6 4z" />
      </svg>
      {saved ? 'On my list' : 'Add to my list'}
    </button>
    {ordering && <OrderSheet by={{ beverageId: wine.id }} listToo onAdded={() => void toggle()} onClose={() => setOrdering(false)} />}
    </>
  )
}
