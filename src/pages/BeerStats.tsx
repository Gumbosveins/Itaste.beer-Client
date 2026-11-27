import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { BeerImage, Spinner, TopBar } from '../components/ui'
import { MedalBadge, ScoreBar } from '../components/TopBeerParts'
import { errorMessage, stats } from '../lib/api'
import { formatScore } from '../lib/topBeers'
import { brand } from '../lib/brand'
import { wineLine } from '../lib/wine'
import { MyListButton } from '../components/MyListButton'
import { OrderButton } from '../components/Ordering'
import type { BeerStats as BeerStatsData, WineInfo } from '../lib/types'

const HISTOGRAM_HEIGHT = 160
const HIGH_SCORE = 8

export default function BeerStats() {
  const { beerId = '' } = useParams()
  const [data, setData] = useState<BeerStatsData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const id = Number.parseInt(beerId, 10)
    if (!Number.isFinite(id)) {
      setError(`That ${brand.item} does not exist`)
      return
    }
    let cancelled = false
    setData(null)
    setError(null)
    stats
      .beer(id)
      .then((result) => {
        if (!cancelled) {
          setData(result)
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(errorMessage(e))
        }
      })
    return () => {
      cancelled = true
    }
  }, [beerId])

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title={`Top ${brand.items}`} />
      <main className="mx-auto flex max-w-[1180px] flex-col gap-6 px-4 pb-16 pt-6 sm:px-6">
        <Link to="/top" className="inline-flex min-h-11 items-center gap-2 self-start font-semibold hover:text-pink-dark">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 6l-6 6 6 6" />
          </svg>
          Back to the chart
        </Link>

        {error && <p className="panel px-6 py-12 text-center text-muted">{error}</p>}
        {!error && !data && (
          <div className="flex justify-center py-16 text-pink">
            <Spinner className="h-8 w-8" />
          </div>
        )}
        {data && <BeerStatsBody data={data} />}
      </main>
    </div>
  )
}

function BeerStatsBody({ data }: { data: BeerStatsData }) {
  const { beer } = data
  return (
    <>
      <section className="panel flex flex-wrap items-center gap-8 p-6 sm:p-9">
        <span className="relative shrink-0">
          <BeerImage src={beer.label} className="h-36 w-36 sm:h-42 sm:w-42" />
          {data.rank !== null && data.rank <= 3 && <MedalBadge rank={data.rank} className="bottom-1 right-0 h-13 w-13 text-xl" />}
        </span>
        <div className="min-w-0 flex-[1_1_320px]">
          <div className="flex flex-wrap gap-2">
            {data.rank !== null ? (
              <>
                <span className="rounded-full bg-pink/10 px-3 py-1.5 text-[13px] font-bold text-pink-dark">#{data.rank} of {data.rankedCount} overall</span>
                {data.styleRank !== null && (
                  <span className="rounded-full bg-foam px-3 py-1.5 text-[13px] font-semibold text-muted">#{data.styleRank} {beer.styleFamily}</span>
                )}
              </>
            ) : (
              <span className="rounded-full bg-foam px-3 py-1.5 text-[13px] font-semibold text-muted">Needs {data.minRatings} ratings to be ranked</span>
            )}
          </div>
          <h1 className="mt-3 font-display text-6xl leading-[0.95] sm:text-[72px]">{beer.name}</h1>
          <p className="mt-2 text-[17px] text-ink/80">{beer.brewery} · {data.wine ? wineLine(data.wine) : beer.style}</p>
          {data.wine && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <MyListButton wine={{ id: beer.id, name: beer.name, maker: beer.brewery, vintage: data.wine.vintage, image: beer.label }} />
              <OrderButton beverageId={beer.id} />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-7">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-[88px] leading-none text-pink-dark">{formatScore(beer.average)}</span>
              <span className="text-muted">/ 10</span>
            </div>
            <div className="text-sm text-muted">average score</div>
          </div>
          <dl className="flex flex-col justify-end gap-2.5">
            <Fact value={String(beer.tasters)} label="tasters" />
            <Fact value={String(beer.tastings)} label="tastings" />
            <Fact value={formatScore(beer.topScore)} label="top score" />
          </dl>
        </div>
      </section>

      {data.wine && <WineDetails data={data} wine={data.wine} />}

      <section className="grid gap-6 lg:grid-cols-2">
        <Categories categories={data.categories} />
        <Histogram histogram={data.histogram} />
      </section>
    </>
  )
}

function WineDetails({ data, wine }: { data: BeerStatsData; wine: WineInfo }) {
  const specs = [
    ['Grapes', wine.grapes],
    ['Region', [wine.region, wine.country].filter(Boolean).join(', ')],
    ['Vintage', wine.vintage ?? 'Non vintage'],
    ['Style', data.beer.style.split(' - ').pop() ?? ''],
  ]
  return (
    <section className="grid gap-6 lg:grid-cols-2">
      <div className="panel p-7">
        <div className="flex flex-wrap gap-4">
          {wine.rating > 0 && (
            <div className="rounded-3xl border border-line px-6 py-5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.22em] text-pink">Vivino community</div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-display text-6xl leading-none">{wine.rating.toFixed(1)}</span>
                <span className="text-muted">/ 5</span>
              </div>
              <div className="mt-1 text-[13px] text-muted">{wine.ratingsCount.toLocaleString('en-US')} ratings</div>
            </div>
          )}
          <dl className="grid min-w-0 flex-[1_1_240px] grid-cols-2 gap-x-6 gap-y-4">
            {specs.filter(([, value]) => value).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {data.description && (
          <>
            <div className="mt-6 text-[11px] font-semibold uppercase tracking-[0.22em] text-pink">From the winery, via Vivino</div>
            <p className="mt-2 font-serif text-xl italic leading-relaxed text-ink/85">{data.description}</p>
          </>
        )}
      </div>
      <div className="panel p-7">
        <h2 className="text-lg font-bold">What tasters found</h2>
        <p className="mt-1 text-sm text-muted">Tasting notes ticked by iTaste tasters</p>
        {data.notes.length === 0 ? (
          <p className="mt-5 text-muted">No tasting notes yet.</p>
        ) : (
          <ul className="mt-5 flex flex-wrap gap-2">
            {data.notes.map((n, i) => (
              <li key={n.note} className={`rounded-full px-4 py-2 font-semibold ${i < 2 ? 'bg-pink text-white' : 'bg-foam text-ink'}`}>
                {n.note} <span className="font-normal opacity-75">{n.count}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

function Fact({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dd className="text-[22px] font-extrabold">{value}</dd>
      <dt className="text-sm text-muted">{label}</dt>
    </div>
  )
}

function Categories({ categories }: { categories: BeerStatsData['categories'] }) {
  return (
    <div className="panel p-7">
      <h2 className="text-lg font-bold">Score by category</h2>
      <p className="mt-1 text-sm text-muted">Average across the tastings that used each category</p>
      <ul className="mt-5 flex flex-col gap-4">
        {categories.map((c) => (
          <li key={c.name} className="grid grid-cols-[130px_minmax(0,1fr)_40px] items-center gap-3.5">
            <span className="truncate font-semibold">{c.name}</span>
            <ScoreBar score={c.average} className="h-2.5" />
            <span className="text-right font-extrabold">{formatScore(c.average)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Histogram({ histogram }: { histogram: number[] }) {
  const max = Math.max(1, ...histogram)
  const peak = histogram.indexOf(Math.max(...histogram))
  return (
    <div className="panel p-7">
      <h2 className="text-lg font-bold">How tasters scored it</h2>
      <p className="mt-1 text-sm text-muted">Number of ratings per score</p>
      <div role="img" aria-label={`Most ratings were around ${peak} out of 10`} className="mt-5 grid h-[200px] grid-cols-11 items-end gap-2">
        {histogram.map((count, score) => (
          <div key={score} className="flex h-full flex-col items-center justify-end gap-1.5">
            <span className="text-xs text-muted">{count > 0 ? count : ''}</span>
            <div
              className={`w-full rounded-t-md rounded-b-sm ${score >= HIGH_SCORE ? 'bg-pink-dark' : 'bg-line'}`}
              style={{ height: Math.max(2, Math.round((count / max) * HISTOGRAM_HEIGHT)) }}
            />
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-2 grid grid-cols-11 gap-2 text-center text-xs text-muted">
        {histogram.map((_, score) => (
          <span key={score}>{score}</span>
        ))}
      </div>
    </div>
  )
}
