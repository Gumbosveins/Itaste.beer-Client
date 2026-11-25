import type { TopBeer } from './types'

export const MAX_SCORE = 10

export interface RankedBeer extends TopBeer {
  rank: number
}

/** Attach the chart position before any filtering, so a filtered list keeps true ranks */
export function withRanks(beers: TopBeer[]): RankedBeer[] {
  return beers.map((beer, i) => ({ ...beer, rank: i + 1 }))
}

/** Style families present in the list, most common first */
export function styleFamilies(beers: TopBeer[], limit: number): string[] {
  const counts = new Map<string, number>()
  for (const beer of beers) {
    if (beer.styleFamily) {
      counts.set(beer.styleFamily, (counts.get(beer.styleFamily) ?? 0) + 1)
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([family]) => family)
}

export function filterBeers<T extends TopBeer>(beers: T[], family: string | null, search: string): T[] {
  const needle = search.trim().toLocaleLowerCase()
  return beers.filter((beer) => {
    if (family && beer.styleFamily !== family) {
      return false
    }
    if (!needle) {
      return true
    }
    return beer.name.toLocaleLowerCase().includes(needle) || beer.brewery.toLocaleLowerCase().includes(needle)
  })
}

/** Second, first, third: the winner stands in the middle */
export function podiumOrder<T>(top: T[]): T[] {
  if (top.length < 3) {
    return top
  }
  return [top[1], top[0], top[2]]
}

export function scoreWidth(score: number): string {
  const percent = Math.min(100, Math.max(0, (score / MAX_SCORE) * 100))
  return `${percent}%`
}

export const formatScore = (score: number): string => score.toFixed(1)
