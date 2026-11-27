import { describe, expect, it } from 'vitest'
import type { LabelReading } from './account'
import { batchTotals, bestChoice, eachLimited, newItem, settle, type BatchItem } from './photoBatch'
import type { WineSearchResult } from './types'

const wine = (wineId: number, years: [number, string, number][]): WineSearchResult =>
  ({ wineId, name: `Wine ${wineId}`, vintages: years.map(([id, year, ratingsCount]) => ({ id, year, ratingsCount })) }) as unknown as WineSearchResult

const label = (vintage: string | null): LabelReading => ({ winery: 'W', wine: 'N', vintage, region: null, country: null, query: 'W N' }) as LabelReading

describe('bestChoice', () => {
  const tignanello = wine(1, [[10, '2019', 50], [11, '2020', 900]])
  it('takes the vintage on the label', () => {
    expect(bestChoice([tignanello], label('2019'))).toEqual({ wine: tignanello, vintageId: 10 })
  })
  it('falls back to the most tasted year', () => {
    expect(bestChoice([tignanello], label(null))?.vintageId).toBe(11)
  })
  it('takes NV when the label has no year', () => {
    const champagne = wine(2, [[20, 'U.V.', 10], [21, '2013', 900]])
    expect(bestChoice([champagne], label(null))?.vintageId).toBe(20)
  })
  it('has nothing without results', () => {
    expect(bestChoice([], label('2019'))).toBeNull()
  })
})

describe('settle', () => {
  const w = wine(1, [[10, '2019', 5]])
  const ready = (key: string): Partial<BatchItem> => ({ status: 'ready', label: null, results: [w], choice: { wine: w, vintageId: 10 }, error: null, key })
  it('fills in a read', () => {
    const items = settle([newItem('a', 'blob:a')], 'a', ready('a') as BatchItem)
    expect(items[0].status).toBe('ready')
    expect(items[0].choice?.vintageId).toBe(10)
  })
  it('counts a second photo of the same wine as another bottle', () => {
    const first = settle([newItem('a', 'blob:a'), newItem('b', 'blob:b')], 'a', ready('a') as BatchItem)
    const both = settle(first, 'b', ready('b') as BatchItem)
    expect(both.map((i) => [i.key, i.quantity])).toEqual([['a', 2]])
  })
})

describe('batchTotals', () => {
  it('counts only matched wines', () => {
    const w = wine(1, [[10, '2019', 5]])
    const items: BatchItem[] = [
      { ...newItem('a', ''), status: 'ready', choice: { wine: w, vintageId: 10 }, quantity: 3 },
      { ...newItem('b', ''), status: 'failed' },
      newItem('c', ''),
    ]
    expect(batchTotals(items)).toEqual({ wines: 1, bottles: 3, reading: 1 })
  })
})

describe('eachLimited', () => {
  it('never runs more than the limit at once', async () => {
    let running = 0
    let most = 0
    const done: number[] = []
    await eachLimited([1, 2, 3, 4, 5], 2, async (n) => {
      running += 1
      most = Math.max(most, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      done.push(n)
      running -= 1
    })
    expect(most).toBe(2)
    expect([...done].sort()).toEqual([1, 2, 3, 4, 5])
  })
})
