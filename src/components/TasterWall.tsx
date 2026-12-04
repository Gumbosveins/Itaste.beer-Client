import { useMemo } from 'react'
import { MoodBadge } from './MoodBadge'
import { fmt, userAverage, type FlashColor, type ScoreMood } from '../lib/scoring'
import type { BeverageReview, DashboardBeverage, ReviewType } from '../lib/types'

/** From this many tasters the full score table no longer fits a TV, so the grid is the default */
export const WALL_FROM = 16

/** Up to this many tasters each tile has room for the category scores and the comment */
const DETAILED_UP_TO = 30

const MEDALS = ['#f5c542', '#c9d1d9', '#d08a4f']
const FRESH_GLOW = 'inset 0 0 0 2px #ffffff, 0 0 22px #ffffff66'

interface TasterWallProps {
  beverage: DashboardBeverage
  reviewTypes: ReviewType[]
  allReviews: BeverageReview[]
  flashes: Record<string, FlashColor>
  moods: Map<string, ScoreMood>
}

interface PartCell {
  id: number
  abbr: string
  score: number | undefined
  tone: Tone
}

type Tone = 'up' | 'down' | 'even'

interface Tile {
  review: BeverageReview
  voted: boolean
  tone: Tone
  average: number
  parts: PartCell[]
  medal: number
  mood: ScoreMood | undefined
}

const tone = (value: number, average: number): Tone => {
  if (value > average) {
    return 'up'
  }
  if (value < average) {
    return 'down'
  }
  return 'even'
}

function buildTiles(beverage: DashboardBeverage, types: ReviewType[], allReviews: BeverageReview[], moods: Map<string, ScoreMood>): Tile[] {
  const ranked = beverage.reviews
    .filter((r) => r.includeInCalculations)
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, MEDALS.length)
    .map((r) => r.userId)
  // Join order keeps every tile in place, so a new score lights up where people expect their name
  return beverage.reviews.map((review) => {
    const voted = review.includeInCalculations
    const ave = userAverage(allReviews, types, review.userId)
    const parts = types.map((t) => {
      const score = voted ? review.parts?.find((p) => p.reviewTypeId === t.reviewId)?.score : undefined
      const avePart = ave.aveParts.find((p) => p.reviewTypeId === t.reviewId)?.score ?? 0
      return { id: t.reviewId, abbr: t.abbr, score, tone: score === undefined ? 'even' : tone(score, avePart) } satisfies PartCell
    })
    return {
      review,
      voted,
      tone: voted ? tone(review.totalScore, ave.aveScore) : 'even',
      average: ave.aveScore,
      parts,
      medal: ranked.indexOf(review.userId),
      mood: moods.get(review.userId),
    }
  })
}

const TILE_TONE: Record<Tone, string> = {
  up: 'bg-up-soft text-up',
  down: 'bg-down-soft text-down',
  even: 'bg-soft-2 text-ink',
}

const TEXT_TONE: Record<Tone, string> = { up: 'text-up', down: 'text-down', even: 'text-ink' }

function layout(count: number, detailed: boolean): { cols: number; rows: number } {
  if (detailed) {
    const cols = count <= 6 ? 3 : count <= 12 ? 4 : count <= 20 ? 5 : 6
    // At least four rows, so a small room does not get giant stretched tiles
    return { cols, rows: Math.max(4, Math.ceil(count / cols)) }
  }
  const cols = Math.max(4, Math.ceil(Math.sqrt(count)))
  return { cols, rows: Math.ceil(count / cols) }
}

export function TasterWall({ beverage, reviewTypes, allReviews, flashes, moods }: TasterWallProps) {
  const types = useMemo(() => [...reviewTypes].sort((a, b) => a.displayOrder - b.displayOrder), [reviewTypes])
  const tiles = useMemo(() => buildTiles(beverage, types, allReviews, moods), [beverage, types, allReviews, moods])
  const detailed = tiles.length <= DETAILED_UP_TO
  const { cols, rows } = layout(tiles.length, detailed)

  return (
    <div
      className="grid min-h-0 flex-1 gap-1.5"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(${detailed ? 112 : 52}px, 1fr))` }}
    >
      {tiles.map((tile) => {
        const fresh = Boolean(flashes[tile.review.userId])
        const medal = tile.medal >= 0 ? MEDALS[tile.medal] : undefined
        const glow = fresh ? FRESH_GLOW : medal ? `inset 0 0 0 2px ${medal}, 0 0 18px ${medal}55` : undefined
        return (
          <div
            key={tile.review.userId}
            className={`relative flex min-w-0 flex-col rounded-xl transition-colors duration-700 ${tile.voted ? TILE_TONE[tile.tone] : 'bg-foam/60 text-ink/35'} ${fresh ? 'tilePop' : ''}`}
            style={glow ? { boxShadow: glow } : undefined}
          >
            {medal && (
              <span
                className={`absolute right-1.5 top-1.5 flex items-center justify-center rounded-full font-extrabold text-panel ${detailed ? 'h-5 w-5 text-[11px]' : 'h-4 w-4 text-[10px]'}`}
                style={{ backgroundColor: medal }}
              >
                {tile.medal + 1}
              </span>
            )}
            {detailed ? <DetailedTile tile={tile} /> : <CompactTile tile={tile} small={cols >= 9} />}
          </div>
        )
      })}
    </div>
  )
}

function CompactTile({ tile, small }: { tile: Tile; small: boolean }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-1.5">
      <span className={`flex w-full min-w-0 items-center justify-center gap-1 font-semibold ${small ? 'text-[12px]' : 'text-sm'} ${tile.voted ? 'text-ink/80' : ''}`}>
        <span className="truncate">{tile.review.username}</span>
        <MoodBadge mood={tile.mood} className={small ? "h-5 w-5 text-base" : "h-6 w-6 text-xl"} />
      </span>
      <span className={`font-display leading-none tabular-nums ${small ? 'text-[24px]' : 'text-[32px]'} ${tile.voted ? '' : 'animate-pulse'}`}>
        {tile.voted ? fmt(tile.review.totalScore, 1) : '…'}
      </span>
    </div>
  )
}

function DetailedTile({ tile }: { tile: Tile }) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-1 p-3">
      <div className="flex min-w-0 items-baseline justify-between gap-2 pr-6">
        <span className={`flex min-w-0 items-center gap-1.5 text-base font-bold ${tile.voted ? 'text-ink' : ''}`}>
          <span className="truncate">{tile.review.username}</span>
          <MoodBadge mood={tile.mood} className="h-8 w-8 text-[26px]" />
        </span>
        <span className="shrink-0 text-[11px] tabular-nums text-ink/45">avg {fmt(tile.average)}</span>
      </div>
      <div className="flex min-w-0 items-end justify-between gap-3">
        <span className={`font-display text-[44px] leading-none tabular-nums ${tile.voted ? '' : 'animate-pulse'}`}>
          {tile.voted ? fmt(tile.review.totalScore, 1) : '…'}
        </span>
        {tile.voted && tile.review.comment && (
          <span className="mb-1 min-w-0 truncate text-right text-[13px] italic text-ink/60">“{tile.review.comment}”</span>
        )}
      </div>
      <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] tabular-nums">
        {tile.parts.map((p) => (
          <span key={p.id} className="whitespace-nowrap">
            <span className="font-bold uppercase tracking-wide text-ink/40">{p.abbr}</span>{' '}
            <span className={`font-semibold ${p.score === undefined ? 'text-ink/30' : TEXT_TONE[p.tone]}`}>{p.score === undefined ? '·' : fmt(p.score, 0)}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
