import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Spinner, TopBar } from '../components/ui'
import { BeerTableHeader, BeerTableRow, Podium, Segmented, StatTile } from '../components/TopBeerParts'
import { errorMessage, stats } from '../lib/api'
import { filterBeers, podiumOrder, styleFamilies, withRanks } from '../lib/topBeers'
import { brand } from '../lib/brand'
import type { StatsPeriod, StatsSort, TopBeers as TopBeersData } from '../lib/types'

const PAGE_SIZE = 25
const FAMILY_CHIPS = 5

const SORTS: { value: StatsSort; label: string }[] = [
  { value: 'rating', label: 'Highest rated' },
  { value: 'tasted', label: 'Most tasted' },
]

const PERIODS: { value: StatsPeriod; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'year', label: 'This year' },
  { value: 'month', label: 'Last 30 days' },
]

export default function TopBeers() {
  const [sort, setSort] = useState<StatsSort>('rating')
  const [period, setPeriod] = useState<StatsPeriod>('all')
  const [family, setFamily] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [shown, setShown] = useState(PAGE_SIZE)
  const [data, setData] = useState<TopBeersData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    stats
      .topBeers(period, sort, brand.id)
      .then((result) => {
        if (!cancelled) {
          setData(result)
          setShown(PAGE_SIZE)
        }
      })
      .catch((error: unknown) => toast.error(errorMessage(error)))
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [period, sort])

  const ranked = useMemo(() => withRanks(data?.beers ?? []), [data])
  const families = useMemo(() => styleFamilies(ranked, FAMILY_CHIPS), [ranked])
  const visible = useMemo(() => filterBeers(ranked, family, search), [ranked, family, search])

  const showPodium = sort === 'rating' && !family && !search.trim() && visible.length >= 3
  const listed = showPodium ? visible.slice(3) : visible
  const minRatings = data?.minRatings ?? 5

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title={`Top ${brand.items}`} />
      <main className="mx-auto flex max-w-[1180px] flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
        <section className="flex flex-wrap items-end justify-between gap-8">
          <div className="min-w-0 flex-[1_1_480px]">
            <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-muted">The iTaste chart</p>
            <h1 className="mt-2 font-display text-6xl leading-[0.95] sm:text-[84px]">{sort === 'rating' ? `Top rated ${brand.items}` : `Most tasted ${brand.items}`}</h1>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-ink/80">
              Ranked from every iTaste tasting. A {brand.item} needs at least {minRatings} revealed ratings to make the chart.
            </p>
          </div>
          {data && (
            <div className="grid flex-[0_1_460px] grid-cols-3 gap-3">
              <StatTile value={data.totals.beers} label={`${brand.items} tasted`} />
              <StatTile value={data.totals.ratings} label="ratings" />
              <StatTile value={data.totals.tastings} label="tastings" />
            </div>
          )}
        </section>

        <section className="flex flex-wrap items-center gap-3">
          <Segmented label="Sort" options={SORTS} value={sort} onChange={setSort} dark />
          <Segmented label="Period" options={PERIODS} value={period} onChange={setPeriod} />
          {families.length > 1 && (
            <div className="order-last flex w-full flex-wrap gap-2">
              {[null, ...families].map((f) => (
                <button
                  key={f ?? 'all'}
                  type="button"
                  aria-pressed={family === f}
                  onClick={() => setFamily(f)}
                  className={`min-h-11 rounded-full border border-line px-4 text-[13px] font-semibold transition ${family === f ? 'bg-white text-ink' : 'text-muted hover:bg-white/60'}`}
                >
                  {f ?? 'All styles'}
                </button>
              ))}
            </div>
          )}
          <label className="flex h-12 w-full items-center gap-2 rounded-[14px] bg-white px-3.5 sm:ml-auto sm:w-64">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-muted" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <span className="sr-only">Search {brand.items}</span>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${brand.item} or ${brand.maker}`} className="w-full bg-transparent outline-none" />
          </label>
        </section>

        {loading && !data && (
          <div className="flex justify-center py-16 text-pink">
            <Spinner className="h-8 w-8" />
          </div>
        )}

        {data && ranked.length === 0 && <EmptyChart minRatings={minRatings} />}

        {data && ranked.length > 0 && visible.length === 0 && <p className="py-10 text-center text-muted">No {brand.items} match that search.</p>}

        {showPodium && <Podium beers={podiumOrder(visible.slice(0, 3))} />}

        {listed.length > 0 && (
          <section className={`panel overflow-hidden transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <BeerTableHeader />
            <ol>
              {listed.slice(0, shown).map((beer) => (
                <BeerTableRow key={beer.id} beer={beer} />
              ))}
            </ol>
            {listed.length > shown && (
              <div className="flex justify-center p-4">
                <button type="button" onClick={() => setShown(shown + PAGE_SIZE)} className="min-h-12 rounded-[14px] bg-foam px-6 font-bold transition hover:bg-line">
                  Show {Math.min(PAGE_SIZE, listed.length - shown)} more {brand.items}
                </button>
              </div>
            )}
          </section>
        )}

        <HostCallout />
      </main>
    </div>
  )
}

function EmptyChart({ minRatings }: { minRatings: number }) {
  return (
    <section className="panel px-6 py-12 text-center">
      <h2 className="font-display text-4xl">The chart is still filling up</h2>
      <p className="mx-auto mt-2 max-w-md text-muted">
        No {brand.item} has {minRatings} revealed ratings for this period yet. Every tasting you host adds to it.
      </p>
    </section>
  )
}

function HostCallout() {
  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-ink px-6 py-7 text-white sm:px-8">
      <div className="flex-[1_1_380px]">
        <div className="font-display text-4xl leading-none">Think you know better?</div>
        <div className="mt-1.5 text-white/80">Host a tasting and your scores count toward the chart.</div>
      </div>
      <Link to="/create" className="rounded-2xl bg-pink-dark px-6 py-4 font-bold transition hover:-translate-y-0.5">
        Create a room
      </Link>
    </section>
  )
}
