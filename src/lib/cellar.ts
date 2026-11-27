import type { Beer } from './types'

// The wine cellar: what a signed in person owns, and when each wine is ready.

export interface CellarDetails {
  quantity: number
  favorite: boolean
  drinkFrom: number | null
  drinkUntil: number | null
  purchasedOn: string | null
  pricePerBottle: number | null
  store: string | null
  note: string | null
}

export interface CellarWine extends CellarDetails {
  id: number
  addedAt: string
  wine: Beer
  /** Bottles drunk from the cellar, and when the last one was */
  drunk: number
  lastDrunkAt: string | null
}

export type DrinkStatus = 'wait' | 'ready' | 'soon' | 'past' | 'unknown'

/** Where a wine is in its drinking window this year */
export function drinkStatus(from: number | null, until: number | null, year: number): DrinkStatus {
  if (from === null && until === null) {
    return 'unknown'
  }
  if (from !== null && year < from) {
    return 'wait'
  }
  if (until !== null && year > until) {
    return 'past'
  }
  if (until !== null && until - year <= 1) {
    return 'soon'
  }
  return 'ready'
}

export const STATUS_LABEL: Record<DrinkStatus, string> = {
  wait: 'Not ready yet',
  ready: 'Ready to drink',
  soon: 'Drink soon',
  past: 'Past its window',
  unknown: 'No window set',
}

/** "2027 to 2035", "from 2027", "until 2030" */
export function windowLabel(from: number | null, until: number | null): string | null {
  if (from !== null && until !== null) {
    return from === until ? `In ${from}` : `${from} to ${until}`
  }
  if (from !== null) {
    return `From ${from}`
  }
  if (until !== null) {
    return `Until ${until}`
  }
  return null
}

export type CellarFilter = 'all' | 'ready' | 'favorites' | 'drunk'

export function filterCellar(cellar: readonly CellarWine[], filter: CellarFilter, year: number): CellarWine[] {
  switch (filter) {
    case 'ready':
      return cellar.filter((c) => c.quantity > 0 && ['ready', 'soon'].includes(drinkStatus(c.drinkFrom, c.drinkUntil, year)))
    case 'favorites':
      return cellar.filter((c) => c.favorite)
    case 'drunk':
      // Wines emptied before drinks were logged count as drunk too
      return cellar.filter((c) => c.drunk > 0 || c.quantity === 0)
    default:
      return cellar.filter((c) => c.quantity > 0)
  }
}

export interface VintageGroup {
  vintage: string
  wines: CellarWine[]
}

const NON_VINTAGE = 'Non vintage'

/** Newest vintage first, non vintage wines last; wines within a vintage by name */
export function groupByVintage(cellar: readonly CellarWine[]): VintageGroup[] {
  const groups = new Map<string, CellarWine[]>()
  for (const c of cellar) {
    const key = c.wine.wine?.vintage || NON_VINTAGE
    groups.set(key, [...(groups.get(key) ?? []), c])
  }
  return [...groups.entries()]
    .map(([vintage, wines]) => ({ vintage, wines: [...wines].sort((a, b) => a.wine.name.localeCompare(b.wine.name)) }))
    .sort((a, b) => {
      if (a.vintage === NON_VINTAGE) {
        return 1
      }
      if (b.vintage === NON_VINTAGE) {
        return -1
      }
      return b.vintage.localeCompare(a.vintage)
    })
}

export interface CellarTotals {
  bottles: number
  wines: number
  readyBottles: number
  value: number
}

export function cellarTotals(cellar: readonly CellarWine[], year: number): CellarTotals {
  return cellar.reduce<CellarTotals>(
    (t, c) => {
      const ready = ['ready', 'soon'].includes(drinkStatus(c.drinkFrom, c.drinkUntil, year))
      return {
        bottles: t.bottles + c.quantity,
        wines: t.wines + (c.quantity > 0 ? 1 : 0),
        readyBottles: t.readyBottles + (ready ? c.quantity : 0),
        value: t.value + c.quantity * (c.pricePerBottle ?? 0),
      }
    },
    { bottles: 0, wines: 0, readyBottles: 0, value: 0 },
  )
}

export const emptyDetails = (): CellarDetails => ({
  quantity: 1,
  favorite: false,
  drinkFrom: null,
  drinkUntil: null,
  purchasedOn: null,
  pricePerBottle: null,
  store: null,
  note: null,
})

/** Parses a year field; empty means no year */
export function parseYear(text: string): number | null {
  const trimmed = text.trim()
  if (!/^\d{4}$/.test(trimmed)) {
    return null
  }
  return Number(trimmed)
}

/** 125.820 kr. (Icelandic grouping, without relying on the browser having Icelandic locale data) */
export const formatIsk = (amount: number): string => `${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} kr.`
