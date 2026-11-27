import { describe, expect, it } from 'vitest'
import { cellarTotals, formatIsk, drinkStatus, emptyDetails, filterCellar, groupByVintage, parseYear, windowLabel, type CellarWine } from './cellar'
import type { Beer } from './types'

const wine = (id: number, name: string, vintage: string | null): Beer =>
  ({ id, name, wine: vintage === null ? null : { vintage, region: '', country: '', grapes: '', rating: 4, ratingsCount: 1 } }) as unknown as Beer

const row = (id: number, name: string, vintage: string | null, extra: Partial<CellarWine> = {}): CellarWine => ({
  ...emptyDetails(),
  id,
  addedAt: '2026-11-27T00:00:00Z',
  drunk: 0,
  lastDrunkAt: null,
  wine: wine(id, name, vintage),
  ...extra,
})

describe('drinkStatus', () => {
  it('waits until the first year', () => {
    expect(drinkStatus(2027, null, 2026)).toBe('wait')
    expect(drinkStatus(2027, null, 2027)).toBe('ready')
  })
  it('warns in the last year and after', () => {
    expect(drinkStatus(2020, 2030, 2026)).toBe('ready')
    expect(drinkStatus(2020, 2027, 2026)).toBe('soon')
    expect(drinkStatus(2020, 2025, 2026)).toBe('past')
  })
  it('knows nothing without a window', () => {
    expect(drinkStatus(null, null, 2026)).toBe('unknown')
  })
})

describe('windowLabel', () => {
  it('reads naturally', () => {
    expect(windowLabel(2027, 2035)).toBe('2027 to 2035')
    expect(windowLabel(2027, null)).toBe('From 2027')
    expect(windowLabel(null, 2030)).toBe('Until 2030')
    expect(windowLabel(null, null)).toBeNull()
  })
})

describe('groupByVintage', () => {
  it('puts the newest vintage first and non vintage last', () => {
    const groups = groupByVintage([row(1, 'B', '2016'), row(2, 'NV', null), row(3, 'A', '2019'), row(4, 'A', '2016')])
    expect(groups.map((g) => g.vintage)).toEqual(['2019', '2016', 'Non vintage'])
    expect(groups[1].wines.map((w) => w.id)).toEqual([4, 1])
  })
})

describe('filterCellar and totals', () => {
  const cellar = [
    row(1, 'Ready', '2016', { quantity: 6, drinkFrom: 2020, pricePerBottle: 5000 }),
    row(2, 'Waiting', '2022', { quantity: 12, drinkFrom: 2028, favorite: true }),
    row(3, 'Gone', '2010', { quantity: 0 }),
    row(4, 'Opened', '2019', { quantity: 2, drunk: 1, lastDrunkAt: '2026-11-20T19:00:00Z' }),
  ]
  it('filters', () => {
    expect(filterCellar(cellar, 'all', 2026).map((c) => c.id)).toEqual([1, 2, 4])
    expect(filterCellar(cellar, 'ready', 2026).map((c) => c.id)).toEqual([1])
    expect(filterCellar(cellar, 'favorites', 2026).map((c) => c.id)).toEqual([2])
    expect(filterCellar(cellar, 'drunk', 2026).map((c) => c.id)).toEqual([3, 4])
  })
  it('adds up', () => {
    expect(cellarTotals(cellar, 2026)).toEqual({ bottles: 20, wines: 3, readyBottles: 6, value: 30000 })
  })
})

describe('parseYear', () => {
  it('takes four digits only', () => {
    expect(parseYear(' 2027 ')).toBe(2027)
    expect(parseYear('')).toBeNull()
    expect(parseYear('27')).toBeNull()
  })
})

describe('formatIsk', () => {
  it('groups thousands with dots', () => {
    expect(formatIsk(125820)).toBe('125.820 kr.')
    expect(formatIsk(990)).toBe('990 kr.')
  })
})
