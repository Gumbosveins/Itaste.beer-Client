import { describe, expect, it } from 'vitest'
import { filterBeers, podiumOrder, scoreWidth, styleFamilies, withRanks } from './topBeers'
import type { TopBeer } from './types'

const beer = (id: number, name: string, brewery: string, styleFamily: string): TopBeer => ({
  id,
  name,
  brewery,
  style: styleFamily,
  styleFamily,
  label: null,
  average: 8,
  topScore: 9,
  ratings: 5,
  tasters: 5,
  tastings: 1,
})

const beers = withRanks([
  beer(1, 'Jólabolla', 'Malbygg', 'Stout'),
  beer(2, 'Gull', 'Ölgerðin', 'Lager'),
  beer(3, 'Jólagull', 'Ölgerðin', 'Belgian Blonde'),
  beer(4, 'Tuborg Juleøl', 'Carlsberg Group', 'Lager'),
])

describe('withRanks', () => {
  it('numbers beers from one in list order', () => {
    expect(beers.map((b) => b.rank)).toEqual([1, 2, 3, 4])
  })
})

describe('styleFamilies', () => {
  it('orders families by count then name and respects the limit', () => {
    expect(styleFamilies(beers, 2)).toEqual(['Lager', 'Belgian Blonde'])
  })
})

describe('filterBeers', () => {
  it('filters by family and keeps the original rank', () => {
    const lagers = filterBeers(beers, 'Lager', '')
    expect(lagers.map((b) => b.rank)).toEqual([2, 4])
  })
  it('searches name and brewery without case', () => {
    expect(filterBeers(beers, null, 'ölGERÐIN').map((b) => b.id)).toEqual([2, 3])
    expect(filterBeers(beers, null, 'bolla').map((b) => b.id)).toEqual([1])
  })
  it('returns everything for an empty search', () => {
    expect(filterBeers(beers, null, '   ')).toHaveLength(4)
  })
})

describe('podiumOrder', () => {
  it('puts the winner in the middle', () => {
    expect(podiumOrder(['a', 'b', 'c'])).toEqual(['b', 'a', 'c'])
  })
  it('leaves short lists alone', () => {
    expect(podiumOrder(['a', 'b'])).toEqual(['a', 'b'])
  })
})

describe('scoreWidth', () => {
  it('maps a 0 to 10 score to a clamped percentage', () => {
    expect(scoreWidth(8.5)).toBe('85%')
    expect(scoreWidth(12)).toBe('100%')
    expect(scoreWidth(-1)).toBe('0%')
  })
})
