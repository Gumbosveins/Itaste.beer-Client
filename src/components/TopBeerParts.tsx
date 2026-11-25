import { Link } from 'react-router'
import { BeerImage } from './ui'
import { brand } from '../lib/brand'
import { formatScore, scoreWidth, type RankedBeer } from '../lib/topBeers'

const MEDALS = ['bg-[#f2c94c]', 'bg-[#d5d0cb]', 'bg-[#e1a87a]']

interface SegmentedProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  dark?: boolean
}

export function Segmented<T extends string>({ label, options, value, onChange, dark = false }: SegmentedProps<T>) {
  const active = dark ? 'bg-ink text-white' : 'bg-foam text-ink'
  return (
    <div role="group" aria-label={label} className="flex w-full gap-1 rounded-[14px] bg-white p-1 sm:w-auto">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-11 flex-1 whitespace-nowrap rounded-[10px] px-3 text-sm sm:px-4 font-semibold transition sm:flex-none ${o.value === value ? active : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function StatTile({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-[18px] bg-white px-4 py-4">
      <div className="font-display text-[40px] leading-none">{value.toLocaleString('en-US')}</div>
      <div className="mt-1 text-[13px] text-muted">{label}</div>
    </div>
  )
}

export function ScoreBar({ score, className = 'h-2' }: { score: number; className?: string }) {
  return (
    <div className={`flex-1 overflow-hidden rounded-full bg-line ${className}`}>
      <div className="h-full rounded-full bg-pink-dark" style={{ width: scoreWidth(score) }} />
    </div>
  )
}

export function MedalBadge({ rank, className }: { rank: number; className: string }) {
  return (
    <span className={`absolute flex items-center justify-center rounded-full border-[3px] border-white font-extrabold text-ink ${MEDALS[rank - 1] ?? 'bg-white'} ${className}`}>
      {rank}
    </span>
  )
}

export function Podium({ beers }: { beers: RankedBeer[] }) {
  return (
    <section className="grid items-end gap-5 md:grid-cols-3">
      {beers.map((beer) => {
        const first = beer.rank === 1
        return (
          <Link
            key={beer.id}
            to={`${brand.detailPath}/${beer.id}`}
            className={`panel flex flex-col items-center text-center transition hover:-translate-y-0.5 ${first ? 'px-6 pb-8 pt-10 md:order-none' : 'px-6 pb-6 pt-7'} ${first ? 'order-first' : ''}`}
          >
            <span className="relative">
              <BeerImage src={beer.label} className={first ? 'h-32 w-32' : 'h-26 w-26'} />
              <MedalBadge rank={beer.rank} className="-bottom-1.5 -right-1.5 h-10 w-10 text-base" />
            </span>
            <span className="mt-4 text-xl font-bold">{beer.name}</span>
            <span className="mt-1 text-sm text-muted">{beer.brewery}</span>
            <span className="mt-4 flex items-baseline gap-1.5">
              <span className="font-display text-[64px] leading-none text-pink-dark">{formatScore(beer.average)}</span>
              <span className="text-muted">/ 10</span>
            </span>
            <span className="mt-2 text-[13px] text-muted">{beer.tasters} tasters · {beer.tastings} tastings</span>
          </Link>
        )
      })}
    </section>
  )
}

const ROW_GRID = 'md:grid md:grid-cols-[56px_minmax(0,1fr)_180px_200px_80px_80px] md:gap-4'

export function BeerTableHeader() {
  return (
    <div className={`hidden border-b border-line px-6 py-3.5 text-xs font-bold uppercase tracking-[0.08em] text-muted ${ROW_GRID}`}>
      <div>Rank</div>
      <div>{brand.Item}</div>
      <div>Style</div>
      <div>Average score</div>
      <div className="text-right">Tasters</div>
      <div className="text-right">Tastings</div>
    </div>
  )
}

export function BeerTableRow({ beer }: { beer: RankedBeer }) {
  return (
    <li>
      <Link to={`${brand.detailPath}/${beer.id}`} className={`flex items-center gap-3 border-b border-line px-4 py-3 transition hover:bg-foam md:px-6 ${ROW_GRID} md:items-center`}>
        <div className="w-7 text-center font-display text-2xl text-muted md:w-auto md:text-left md:text-[30px]">{beer.rank}</div>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <BeerImage src={beer.label} className="h-10 w-10 shrink-0 md:h-12 md:w-12" />
          <div className="min-w-0 flex-1">
            <div className="truncate font-bold">{beer.name}</div>
            <div className="truncate text-sm text-muted">
              {beer.brewery}
              <span className="md:hidden"> · {beer.tasters} tasters</span>
            </div>
            <ScoreBar score={beer.average} className="mt-1.5 h-1.5 md:hidden" />
          </div>
        </div>
        <div className="hidden md:block">
          <span className="inline-block max-w-full truncate rounded-full bg-foam px-3 py-1.5 text-[13px] text-muted">{beer.style}</span>
        </div>
        <div className="flex items-center gap-3">
          <ScoreBar score={beer.average} className="hidden h-2 md:block" />
          <span className="w-9 text-right text-[17px] font-extrabold">{formatScore(beer.average)}</span>
        </div>
        <div className="hidden text-right tabular-nums md:block">{beer.tasters}</div>
        <div className="hidden text-right tabular-nums md:block">{beer.tastings}</div>
      </Link>
    </li>
  )
}
