import { useSyncExternalStore } from 'react'

// A personal shopping list of wines. There are no accounts, so it lives in this browser only.

export interface ListWine {
  id: number
  name: string
  maker: string
  vintage: string | null
  image: string | null
  addedAt: string
  /** Room code of a blind tasting; the wine stays a mystery on the list until that tasting ends */
  blindRoom?: string | null
}

export type NewListWine = Omit<ListWine, 'addedAt'>

const STORAGE_KEY = 'itaste.myList'
const CHANGE_EVENT = 'itaste:mylist'
const MAX_WINES = 200

function isListWine(value: unknown): value is ListWine {
  if (!value || typeof value !== 'object') {
    return false
  }
  const w = value as Record<string, unknown>
  return typeof w.id === 'number' && typeof w.name === 'string' && typeof w.maker === 'string' && typeof w.addedAt === 'string'
}

/** Reads a stored list, dropping anything malformed */
export function parseList(raw: string | null): ListWine[] {
  if (!raw) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isListWine) : []
  } catch {
    return []
  }
}

/**
 * The same list entry. A wine saved during a blind tasting is its own entry, so a wine already on the
 * list never shows as saved in a blind room (that would give it away).
 */
export const sameEntry = (a: Pick<ListWine, 'id' | 'blindRoom'>, b: Pick<ListWine, 'id' | 'blindRoom'>): boolean =>
  a.id === b.id && (a.blindRoom ?? null) === (b.blindRoom ?? null)

/** Adds the wine to the top of the list, or takes it off if it is already there */
export function toggleWine(list: readonly ListWine[], wine: NewListWine, now: Date = new Date()): ListWine[] {
  if (list.some((w) => sameEntry(w, wine))) {
    return list.filter((w) => !sameEntry(w, wine))
  }
  return [{ ...wine, addedAt: now.toISOString() }, ...list].slice(0, MAX_WINES)
}

/** Unmasks the wines saved during a blind tasting once every wine in it has been revealed */
export function revealBlind(list: readonly ListWine[], roomCode: string): ListWine[] {
  const unmasked = list.map((w) => (w.blindRoom === roomCode ? { ...w, blindRoom: null } : w))
  // A revealed wine may already have been on the list; keep one entry
  return unmasked.filter((w, i) => w.blindRoom || unmasked.findIndex((o) => sameEntry(o, w)) === i)
}

export const isMystery = (wine: ListWine): boolean => Boolean(wine.blindRoom)

/** Wines are stored under the negated Vivino vintage id */
export const vivinoUrl = (wine: Pick<ListWine, 'id'>): string => `https://www.vivino.com/wines/${Math.abs(wine.id)}`

function readRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

let cachedRaw: string | null | undefined
let cachedList: ListWine[] = []

function snapshot(): ListWine[] {
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedList = parseList(raw)
  }
  return cachedList
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
  }
}

/** Saves the toggle; returns false when the browser will not store it (private mode) */
export function toggleMyList(wine: NewListWine): boolean {
  return write(toggleWine(snapshot(), wine))
}

function write(list: ListWine[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    return false
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
  return true
}

/** Called by the taster room when a blind tasting is over */
export function revealBlindRoom(roomCode: string): void {
  const list = snapshot()
  if (list.some((w) => w.blindRoom === roomCode)) {
    write(revealBlind(list, roomCode))
  }
}

export function removeFromMyList(entry: Pick<ListWine, 'id' | 'blindRoom'>): void {
  write(snapshot().filter((w) => !sameEntry(w, entry)))
}

export function useMyList(): ListWine[] {
  return useSyncExternalStore(subscribe, snapshot, () => [])
}
