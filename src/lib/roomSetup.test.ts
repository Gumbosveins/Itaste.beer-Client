import { describe, expect, it } from 'vitest'
import { DEFAULT_CATEGORIES, WINE_CATEGORIES, defaultCategories, savedBeers } from './roomSetup'
import type { DashboardBeverage, ReviewTypeOption } from './types'

const options: ReviewTypeOption[] = [
  { id: 1, name: 'Bottle Design', isNew: false },
  { id: 2, name: 'Look in Glass', isNew: false },
  { id: 3, name: 'Smell / Aroma', isNew: false },
  { id: 4, name: 'Taste', isNew: false },
  { id: 5, name: 'Mouthfeel', isNew: false },
  { id: 6, name: 'After Taste', isNew: false },
]

describe('category presets', () => {
  it('add up to 100', () => {
    expect(DEFAULT_CATEGORIES.reduce((sum, [, weight]) => sum + weight, 0)).toBe(100)
    expect(WINE_CATEGORIES.reduce((sum, [, weight]) => sum + weight, 0)).toBe(100)
  })
})

describe('defaultCategories', () => {
  it('maps default names to the available category ids', () => {
    const picked = defaultCategories(options)
    expect(picked.map((c) => c.id)).toEqual([4, 3, 2, 5, 6])
    expect(picked.map((c) => c.maxValue)).toEqual(['40', '20', '15', '15', '10'])
    expect(picked.every((c) => !c.isNew && c.key === `t${c.id}`)).toBe(true)
  })
  it('uses the wine weights when asked', () => {
    expect(defaultCategories(options, WINE_CATEGORIES).map((c) => [c.id, c.maxValue])).toEqual([[3, '25'], [4, '35'], [6, '20'], [2, '10'], [5, '10']])
  })
  it('returns nothing when a default category is missing', () => {
    expect(defaultCategories(options.filter((o) => o.name !== 'Mouthfeel'))).toEqual([])
  })
})

describe('savedBeers', () => {
  const beverage = (beverageId: number, displayOrder: number): DashboardBeverage =>
    ({ id: beverageId * 10, beverageId, displayOrder, name: `Beer ${beverageId}`, manufacturer: 'Malbygg', typeName: 'Stout', imageUrlSm: null, imageUrlMed: null, alcoholPercentage: 5, ibu: 20, desc: null }) as DashboardBeverage

  it('orders by display order and uses the beverage id', () => {
    const beers = savedBeers([beverage(7, 1), beverage(3, 0)])
    expect(beers.map((b) => b.id)).toEqual([3, 7])
    expect(beers[0].brewery.name).toBe('Malbygg')
  })
})
