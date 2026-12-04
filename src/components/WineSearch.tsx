import { useEffect, useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button, Spinner } from './ui'
import { OrderButton } from './Ordering'
import { errorMessage, wines } from '../lib/api'
import { defaultVintage, formatCount, typeColors, vintageLabel, wineBeverageId } from '../lib/wine'
import type { Beer, WineSearchResult } from '../lib/types'

interface WineSearchProps {
  excludeIds: Set<number>
  onAdd: (wine: Beer) => void | Promise<void>
  busyId?: number | null
}

/** Search Vivino, pick a vintage and add it to the room */
export function WineSearch({ excludeIds, onAdd, busyId = null }: WineSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<WineSearchResult[]>([])
  const [searching, setSearching] = useState(false)
  const [searched, setSearched] = useState(false)
  const [saving, setSaving] = useState<number | null>(null)
  const [featured, setFeatured] = useState<WineSearchResult[]>([])

  useEffect(() => {
    let live = true
    wines
      .featured()
      .then((list) => {
        if (live) {
          setFeatured(list)
        }
      })
      .catch((error: unknown) => console.warn('Featured wines failed', error))
    return () => {
      live = false
    }
  }, [])

  const search = async (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q.length < 2) {
      toast.error('Type a wine, winery or region first')
      return
    }
    setSearching(true)
    try {
      setResults(await wines.search(q))
      setSearched(true)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSearching(false)
    }
  }

  const add = async (wine: WineSearchResult, vintageId: number) => {
    setSaving(vintageId)
    try {
      await onAdd(await wines.save(wine.wineId, vintageId))
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={(e) => void search(e)} className="flex h-16 items-center gap-3 rounded-full border border-line bg-white pl-6 pr-2">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search wines</span>
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (e.target.value.trim() === '') {
                setSearched(false)
                setResults([])
              }
            }}
            placeholder="Search wine, winery or region"
            className="w-full bg-transparent text-lg outline-none"
          />
        </label>
        <Button type="submit" busy={searching} className="h-12 rounded-full px-6">Search</Button>
      </form>
      <p className="px-2 text-sm text-muted">Wine data, bottle shots and ratings from Vivino.</p>

      {searching && <div className="flex justify-center text-pink"><Spinner className="h-8 w-8" /></div>}
      {!searching && searched && results.length === 0 && <p className="text-center text-muted">No wines found. Try the winery and the wine name.</p>}
      {!searching && results.length > 0 && (
        <WineResultList
          results={results}
          actionLabel="Add"
          isDone={(vintageId) => excludeIds.has(wineBeverageId(vintageId))}
          busyVintageId={saving ?? (busyId !== null ? -busyId : null)}
          onPick={(wine, vintageId) => void add(wine, vintageId)}
        />
      )}
      {!searching && !searched && featured.length > 0 && (
        <section className="space-y-3">
          <h3 className="px-2 font-serif text-2xl font-semibold">From Rolf Johansen &amp; Co.</h3>
          <WineResultList
            results={featured}
            actionLabel="Add"
            isDone={(vintageId) => excludeIds.has(wineBeverageId(vintageId))}
            busyVintageId={saving ?? (busyId !== null ? -busyId : null)}
            onPick={(wine, vintageId) => void add(wine, vintageId)}
          />
        </section>
      )}
    </div>
  )
}

interface WineResultListProps {
  results: WineSearchResult[]
  actionLabel: string
  doneLabel?: string
  /** Picks this year when a wine has it, e.g. the year read off a label */
  preferredYear?: string | null
  isDone?: (vintageId: number) => boolean
  busyVintageId?: number | null
  onPick: (wine: WineSearchResult, vintageId: number) => void
}

/** Vivino results with a vintage picker and one action per wine */
export function WineResultList({ results, actionLabel, doneLabel = 'Added', preferredYear = null, isDone = () => false, busyVintageId = null, onPick }: WineResultListProps) {
  const [picked, setPicked] = useState<Record<number, number>>({})
  return (
    <ul className="space-y-3">
      {results.map((wine) => {
        const vintageId = picked[wine.wineId] ?? defaultVintage(wine, preferredYear)?.id
        const added = vintageId !== undefined && isDone(vintageId)
        const busy = vintageId !== undefined && busyVintageId === vintageId
        const colors = typeColors(wine.type)
        return (
          <li key={wine.wineId} className="flex flex-wrap items-center gap-5 rounded-3xl border border-line bg-white p-4 sm:pr-6">
            <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-2xl bg-white">
              {wine.image ? <img src={wine.image} alt="" className="bottle h-32 w-auto" loading="lazy" /> : <span className="text-xs text-muted">No photo</span>}
            </div>
            <div className="min-w-0 flex-[1_1_260px] space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
                {wine.type && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${colors}`}>{wine.type}</span>}
                <span>{[wine.region, wine.country].filter(Boolean).join(', ')}</span>
              </div>
              <div>
                <div className="text-sm text-muted">{wine.winery}</div>
                <div className="font-serif text-3xl font-semibold leading-tight">{wine.name}</div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                {wine.rating > 0 && (
                  <span className="flex items-center gap-1.5 font-semibold text-ink">
                    <StarIcon />
                    {wine.rating.toFixed(1)}
                    <span className="font-normal text-muted">({formatCount(wine.ratingsCount)})</span>
                  </span>
                )}
                {wine.grapes && <span>{wine.grapes}</span>}
                {wine.alcohol > 0 && <span>{wine.alcohol}%</span>}
              </div>
              {wine.vintages.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`Vintage of ${wine.name}`}>
                  <span className="mr-1 text-xs text-muted">Vintage</span>
                  {wine.vintages.map((v) => {
                    const on = v.id === vintageId
                    return (
                      <button
                        key={v.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setPicked((current) => ({ ...current, [wine.wineId]: v.id }))}
                        className={`h-9 rounded-[10px] border px-3 text-[13px] font-semibold transition ${on ? 'border-pink bg-pink text-white' : 'border-line bg-white hover:border-muted'}`}
                      >
                        {vintageLabel(v.year)}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
            <span className="flex flex-wrap items-center gap-2">
            {vintageId !== undefined && <OrderButton beverageId={wineBeverageId(vintageId)} />}
            <Button
              variant={added ? 'ghost' : 'dark'}
              className="h-12 min-w-28 rounded-full"
              busy={busy}
              disabled={added || vintageId === undefined}
              onClick={() => vintageId !== undefined && onPick(wine, vintageId)}
            >
              {added ? doneLabel : actionLabel}
            </Button>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function StarIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="#a8834a" aria-hidden>
      <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" />
    </svg>
  )
}
