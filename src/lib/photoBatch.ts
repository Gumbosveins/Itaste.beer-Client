import type { LabelReading } from './account'
import type { WineSearchResult } from './types'
import { defaultVintage } from './wine'

// Several bottle photos at once: each label is read, matched to a Vivino vintage and given a bottle count.

/** Claude reads each photo, so a batch stays well inside the daily scan quota */
export const MAX_BATCH = 12
/** Labels read at the same time */
export const READ_AT_ONCE = 3
export const MAX_BOTTLES = 999

export interface BatchChoice {
  wine: WineSearchResult
  vintageId: number
}

export interface BatchItem {
  key: string
  preview: string
  status: 'reading' | 'ready' | 'failed'
  label: LabelReading | null
  results: WineSearchResult[]
  choice: BatchChoice | null
  quantity: number
  error: string | null
}

export const newItem = (key: string, preview: string): BatchItem => ({
  key,
  preview,
  status: 'reading',
  label: null,
  results: [],
  choice: null,
  quantity: 1,
  error: null,
})

/** The best guess for a label: the first Vivino result, at the vintage printed on the label */
export function bestChoice(results: readonly WineSearchResult[], label: LabelReading | null): BatchChoice | null {
  const wine = results[0]
  if (!wine) {
    return null
  }
  // A label with no year is a non vintage bottling, Vivino's U.V.
  const nonVintage = label && !label.vintage ? wine.vintages.find((v) => v.year === 'U.V.') : undefined
  const vintage = nonVintage ?? defaultVintage(wine, label?.vintage ?? null)
  return vintage ? { wine, vintageId: vintage.id } : null
}

/** Adds a finished read; a second photo of a wine already in the batch adds a bottle to it instead */
export function settle(items: readonly BatchItem[], key: string, read: Pick<BatchItem, 'label' | 'results' | 'choice' | 'status' | 'error'>): BatchItem[] {
  const twin = read.choice ? items.find((i) => i.key !== key && i.status === 'ready' && i.choice?.vintageId === read.choice?.vintageId) : undefined
  if (twin) {
    return items
      .filter((i) => i.key !== key)
      .map((i) => (i.key === twin.key ? { ...i, quantity: Math.min(i.quantity + 1, MAX_BOTTLES) } : i))
  }
  return items.map((i) => (i.key === key ? { ...i, ...read } : i))
}

/** Wines that can be added now, and how many bottles they come to */
export function batchTotals(items: readonly BatchItem[]): { wines: number; bottles: number; reading: number } {
  const ready = items.filter((i) => i.status === 'ready' && i.choice !== null && i.quantity > 0)
  return {
    wines: ready.length,
    bottles: ready.reduce((n, i) => n + i.quantity, 0),
    reading: items.filter((i) => i.status === 'reading').length,
  }
}

/** Runs task over every input with at most limit running at once */
export async function eachLimited<T>(inputs: readonly T[], limit: number, task: (input: T) => Promise<void>): Promise<void> {
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < inputs.length) {
      const input = inputs[next]
      next += 1
      await task(input)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, inputs.length) }, worker))
}
