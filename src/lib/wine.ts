import type { WineInfo } from './types'

/** Wines are stored under the negated Vivino vintage id, clear of the Untappd ids beers use */
export const wineBeverageId = (vintageId: number): number => -vintageId

/** Vivino calls the non vintage bottling U.V. */
export const vintageLabel = (year: string): string => (year === 'U.V.' ? 'NV' : year)

export function formatCount(count: number): string {
  if (count >= 1000) {
    return `${Math.round(count / 1000)}k`
  }
  return String(count)
}

const TYPE_COLORS: Record<string, string> = {
  Red: 'bg-[#f3e1e4] text-[#6e1f30]',
  White: 'bg-[#f3eed9] text-[#5e4b12]',
  Sparkling: 'bg-[#e6ecf3] text-[#24405e]',
  'Rosé': 'bg-[#f8e3e6] text-[#8a2c43]',
}

export const typeColors = (type: string): string => TYPE_COLORS[type] ?? 'bg-foam text-ink'

/** "Toscana, Italy · Sangiovese" style line for a stored wine */
export function wineLine(wine: WineInfo): string {
  return [[wine.region, wine.country].filter(Boolean).join(', '), wine.grapes].filter(Boolean).join(' · ')
}

/** Vivino community rating, for comparing with the room */
export const vivinoRating = (wine: WineInfo): string => (wine.rating > 0 ? `Vivino ${wine.rating.toFixed(1)}` : '')
