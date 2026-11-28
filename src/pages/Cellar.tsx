import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { RequireSignIn } from '../components/RequireSignIn'
import { CellarGuide } from '../components/CellarGuide'
import { OrderButton } from '../components/Ordering'
import { ShareButton, ShareSheet } from '../components/ShareWine'
import { Spinner, TopBar } from '../components/ui'
import { CountBadge } from '../components/CountBadge'
import { accountApi, firstName, hasFeature, useFriendRequestCount, type Account } from '../lib/account'
import {
  STATUS_LABEL,
  cellarTotals,
  drinkStatus,
  filterCellar,
  formatIsk,
  groupByVintage,
  windowLabel,
  type CellarFilter,
  type CellarWine,
  type DrinkStatus,
} from '../lib/cellar'
import type { Beer } from '../lib/types'
import { typeColors, wineLine } from '../lib/wine'

const FILTERS: { id: CellarFilter; label: string }[] = [
  { id: 'all', label: 'In the cellar' },
  { id: 'ready', label: 'Ready to drink' },
  { id: 'favorites', label: 'Favorites' },
  { id: 'drunk', label: 'Drunk bottles' },
]

const TOAST_EXIT_MS = 450

const STATUS_STYLE: Record<DrinkStatus, string> = {
  wait: 'bg-soft text-muted',
  ready: 'bg-up-soft text-up',
  soon: 'bg-gold/15 text-gold',
  past: 'bg-down-soft text-down',
  unknown: 'bg-soft text-muted',
}

export default function Cellar() {
  return <RequireSignIn>{(account) => <CellarPage account={account} />}</RequireSignIn>
}

function CellarPage({ account }: { account: Account }) {
  const requestCount = useFriendRequestCount()
  const [cellar, setCellar] = useState<CellarWine[] | null>(null)
  const [filter, setFilter] = useState<CellarFilter>('all')
  const [sharing, setSharing] = useState<Beer | null>(null)
  const [guide, setGuide] = useState(() => !guideHidden())
  const year = new Date().getFullYear()

  const load = useCallback(() => {
    accountApi.cellar().then(setCellar, (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not load your cellar'))
  }, [])
  useEffect(load, [load])

  const totals = useMemo(() => cellarTotals(cellar ?? [], year), [cellar, year])
  const groups = useMemo(() => groupByVintage(filterCellar(cellar ?? [], filter, year)), [cellar, filter, year])

  const update = (next: CellarWine) => setCellar((current) => (current ?? []).map((c) => (c.id === next.id ? next : c)))

  const toggleFavorite = async (c: CellarWine) => {
    try {
      update(await accountApi.updateCellar(c.id, { ...c, favorite: !c.favorite }))
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not save')
    }
  }

  const undrink = async (c: CellarWine) => {
    try {
      update(await accountApi.undrink(c.id))
      toast.success('Back in the cellar')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not undo')
    }
  }

  const drinkOne = async (c: CellarWine) => {
    if (c.quantity === 0) {
      return
    }
    try {
      update(await accountApi.drinkOne(c.id))
      const message = c.quantity === 1 ? `That was the last ${c.wine.name}. Cheers!` : 'Cheers! Moved to Drunk bottles.'
      toast.success(message, {
        action: { label: 'Undo', onClick: () => void undrink(c) },
        // The toast hands focus back to Drink one as it leaves, so the sheet opens once it is gone
        cancel: { label: 'Tell friends', onClick: () => window.setTimeout(() => setSharing(c.wine), TOAST_EXIT_MS) },
      })
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not save')
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="My cellar" right={<Link to="/account" className="rounded-full bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">{firstName(account)}</Link>} />
      <main className="mx-auto flex max-w-4xl flex-col gap-8 px-4 pb-20 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-5xl leading-none sm:text-6xl">My cellar</h1>
            {cellar && cellar.length > 0 && (
              <p className="mt-3 text-muted">
                {totals.bottles} {totals.bottles === 1 ? 'bottle' : 'bottles'} of {totals.wines} {totals.wines === 1 ? 'wine' : 'wines'}
                {totals.readyBottles > 0 && <> · <span className="font-semibold text-up">{totals.readyBottles} ready to drink</span></>}
                {totals.value > 0 && <> · {formatIsk(totals.value)}</>}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {!guide && (
              <button type="button" onClick={() => setGuide(true)} className="inline-flex min-h-12 items-center rounded-full border border-line bg-white px-5 font-semibold transition hover:border-muted">
                How it works
              </button>
            )}
            <Link to="/friends" className="inline-flex min-h-12 items-center rounded-full border border-line bg-white px-5 font-semibold transition hover:border-muted">
              Friends<CountBadge count={requestCount} label={`${requestCount} friend requests`} />
            </Link>
            {hasFeature(account, 'ordering') && (
              <Link to="/suppliers" className="inline-flex min-h-12 items-center rounded-full border border-line bg-white px-5 font-semibold transition hover:border-muted">
                Suppliers
              </Link>
            )}
            {hasFeature(account, 'pairing') && (
              <Link to="/pairing" className="inline-flex min-h-12 items-center rounded-full border border-line bg-white px-5 font-semibold transition hover:border-muted">
                Food pairing
              </Link>
            )}
            <Link to="/cellar/add" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-pink px-6 font-semibold text-white transition hover:bg-pink-dark">
              <span aria-hidden className="text-xl leading-none">+</span> Add wine
            </Link>
          </div>
        </div>

        {cellar === null && <div className="flex justify-center py-16 text-pink"><Spinner className="h-8 w-8" /></div>}

        {cellar !== null && guide && (
          <CellarGuide
            cellar={cellar}
            onFilter={(f) => {
              setFilter(f)
              document.getElementById('cellar-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
            }}
            onClose={() => {
              setGuide(false)
              hideGuide()
            }}
          />
        )}

        {cellar !== null && cellar.length === 0 && !guide && (
          <section className="panel px-6 py-14 text-center">
            <h2 className="font-display text-3xl">Your cellar is empty</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">Take a photo of a bottle or search by name. Add how many you have and when to drink them.</p>
            <Link to="/cellar/add" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-pink px-6 font-semibold text-white transition hover:bg-pink-dark">
              Add your first wine
            </Link>
          </section>
        )}

        {cellar !== null && cellar.length > 0 && (
          <>
            <div id="cellar-list" className="flex scroll-mt-24 flex-wrap gap-2" role="tablist" aria-label="Show">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition ${filter === f.id ? 'border-ink bg-ink text-foam' : 'border-line bg-white hover:border-muted'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {groups.length === 0 && <p className="py-10 text-center text-muted">Nothing here.</p>}
            {groups.map((group) => (
              <section key={group.vintage} aria-labelledby={`vintage-${group.vintage}`}>
                <h2 id={`vintage-${group.vintage}`} className="mb-3 flex items-baseline gap-3 font-serif text-3xl font-semibold">
                  {group.vintage}
                  <span className="font-sans text-sm font-normal text-muted">
                    {filter === 'drunk' ? `${group.wines.reduce((n, c) => n + c.drunk, 0)} drunk` : `${group.wines.reduce((n, c) => n + c.quantity, 0)} bottles`}
                  </span>
                </h2>
                <ul className="flex flex-col gap-3">
                  {group.wines.map((c) => (
                    <CellarRow key={c.id} item={c} year={year} drunkView={filter === 'drunk'} onFavorite={() => void toggleFavorite(c)} onDrink={() => void drinkOne(c)} />
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </main>
      {sharing && <ShareSheet wine={sharing} onClose={() => setSharing(null)} />}
    </div>
  )
}

interface CellarRowProps {
  item: CellarWine
  year: number
  /** Shows how many were drunk and when, instead of what is left */
  drunkView: boolean
  onFavorite: () => void
  onDrink: () => void
}

function CellarRow({ item, year, drunkView, onFavorite, onDrink }: CellarRowProps) {
  const status = drinkStatus(item.drinkFrom, item.drinkUntil, year)
  const drinkWindow = windowLabel(item.drinkFrom, item.drinkUntil)
  const line = item.wine.wine ? wineLine(item.wine.wine) : ''
  const type = item.wine.type.split(' - ')[0]
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-white p-4">
      <span className="flex h-24 w-16 shrink-0 items-center justify-center">
        {item.wine.lableSM ? <img src={item.wine.lableSM} alt="" className="bottle max-h-24 w-auto" loading="lazy" /> : null}
      </span>
      <Link to={`/cellar/${item.id}`} className="group min-w-0 flex-[1_1_220px]">
        <span className="block text-sm text-muted">{item.wine.brewery.name}</span>
        <span className="block font-serif text-2xl font-semibold leading-tight group-hover:text-pink">{item.wine.name}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-2.5 py-0.5 font-semibold ${typeColors(type)}`}>{type}</span>
          {drunkView && item.lastDrunkAt && <span className="text-muted">Last opened {formatDrunkDate(item.lastDrunkAt)}</span>}
          {!drunkView && item.quantity > 0 && (
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${STATUS_STYLE[status]}`}>
              {STATUS_LABEL[status]}{drinkWindow && status !== 'unknown' ? ` · ${drinkWindow}` : ''}
            </span>
          )}
          {line && <span className="text-muted">{line}</span>}
        </span>
      </Link>
      <span className="flex items-center gap-2">
        <span className="min-w-14 text-center">
          <span className="block font-serif text-3xl font-semibold leading-none">{drunkView ? item.drunk : item.quantity}</span>
          <span className="text-xs text-muted">{drunkView ? 'drunk' : item.quantity === 1 ? 'bottle' : 'bottles'}</span>
        </span>
        <button
          type="button"
          onClick={onFavorite}
          aria-pressed={item.favorite}
          aria-label={item.favorite ? `Remove ${item.wine.name} from favorites` : `Add ${item.wine.name} to favorites`}
          className={`flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-foam ${item.favorite ? 'text-pink' : 'text-muted'}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill={item.favorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
          </svg>
        </button>
        {drunkView ? <ShareButton wine={item.wine} /> : <OrderButton beverageId={item.wine.id} showPrice={false} />}
        {!drunkView && item.quantity > 0 && (
          <button type="button" onClick={onDrink} className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold transition hover:border-muted">
            Drink one
          </button>
        )}
      </span>
    </li>
  )
}

/** "20 Nov 2026" */
const formatDrunkDate = (iso: string): string => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

const GUIDE_KEY = 'itaste:cellarGuideHidden'

/** The guide shows until the person hides it; remembered in this browser only */
function guideHidden(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_KEY) === '1'
  } catch {
    return false
  }
}

function hideGuide(): void {
  try {
    window.localStorage.setItem(GUIDE_KEY, '1')
  } catch {
    // Storage blocked: the guide comes back on the next visit, which is harmless
  }
}
