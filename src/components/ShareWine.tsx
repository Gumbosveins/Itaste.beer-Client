import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Button } from './ui'
import { accountApi } from '../lib/account'
import { MAX_SHARE_NOTE } from '../lib/friends'
import type { Beer } from '../lib/types'

/** "Tell friends" next to a wine; opens the share sheet */
export function ShareButton({ wine, className = '' }: { wine: Beer; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
        }}
        className={`inline-flex min-h-11 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold transition hover:border-muted ${className}`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
        </svg>
        Tell friends
      </button>
      {open && <ShareSheet wine={wine} onClose={() => setOpen(false)} />}
    </>
  )
}

/** Recommend a wine to friends, or warn them off it, with a short note */
export function ShareSheet({ wine, onClose }: { wine: Beer; onClose: () => void }) {
  const [recommend, setRecommend] = useState(true)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const send = async () => {
    setBusy(true)
    try {
      await accountApi.shareWine(wine.id, recommend, note.trim() || null)
      setDone(true)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not share the wine')
    } finally {
      setBusy(false)
    }
  }

  const choice = (on: boolean) =>
    `flex min-h-16 flex-1 flex-col items-center justify-center rounded-2xl border-2 px-3 font-semibold transition ${on ? 'border-pink bg-pink/5 text-ink' : 'border-line bg-white text-muted hover:border-muted'}`

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Tell friends" onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-[28px] bg-foam p-6 shadow-2xl sm:rounded-[28px]">
        {done ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <h2 className="font-display text-4xl leading-none">Shared</h2>
            <p className="text-muted">Your friends see it on their Friends page.</p>
            <div className="mt-2 flex gap-4 text-sm font-semibold">
              <Link to="/friends" onClick={onClose} className="text-pink hover:text-pink-dark">Friends</Link>
              <button type="button" onClick={onClose} className="text-muted hover:text-ink">Close</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <span className="flex h-20 w-12 shrink-0 items-center justify-center">
                {wine.lableSM ? <img src={wine.lableSM} alt="" className="bottle max-h-20 w-auto" /> : null}
              </span>
              <span className="min-w-0">
                <span className="block text-sm text-muted">{wine.brewery.name}</span>
                <span className="block font-serif text-2xl font-semibold leading-tight">{wine.name}</span>
              </span>
            </div>
            <div className="flex gap-3" role="radiogroup" aria-label="Your verdict">
              <button type="button" role="radio" aria-checked={recommend} onClick={() => setRecommend(true)} className={choice(recommend)}>
                <span className="text-2xl" aria-hidden>👍</span>
                Must try
              </button>
              <button type="button" role="radio" aria-checked={!recommend} onClick={() => setRecommend(false)} className={choice(!recommend)}>
                <span className="text-2xl" aria-hidden>👎</span>
                Skip it
              </button>
            </div>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-ink/80">A few words (optional)</span>
              <textarea
                value={note}
                maxLength={MAX_SHARE_NOTE}
                rows={2}
                onChange={(e) => setNote(e.target.value)}
                placeholder={recommend ? 'Perfect with the lamb on Sunday' : 'Thin and tired, not worth it'}
                className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-base outline-none transition focus:border-pink focus:ring-4 focus:ring-pink/15"
              />
            </label>
            <Button busy={busy} onClick={() => void send()} className="h-14 rounded-full text-base">Tell my friends</Button>
          </div>
        )}
      </div>
    </div>
  )
}
