import { useSyncExternalStore } from 'react'
import { accountApi, AUTH_EVENT, currentAccount, ensureAuth, type SavedWineEntry } from './account'

// A personal shopping list of wines. Signed out it lives in this browser; signed in it lives on the account,
// and whatever was in the browser moves onto the account at sign in.

export interface ListWine {
  id: number
  name: string
  maker: string
  vintage: string | null
  image: string | null
  addedAt: string
  /** Server row id when the list lives on the account */
  entryId?: number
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

function localSnapshot(): ListWine[] {
  const raw = readRaw()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedList = parseList(raw)
  }
  return cachedList
}

function writeLocal(list: ListWine[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    return false
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
  return true
}

function clearLocal(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // nothing stored
  }
}

// The account list, loaded once per signed in account

const EMPTY: ListWine[] = []
let serverList: ListWine[] = EMPTY
let serverFor: string | null = null

export const fromEntry = (e: SavedWineEntry): ListWine => ({
  id: e.beverageId,
  entryId: e.id,
  name: e.name ?? '',
  maker: e.maker ?? '',
  vintage: e.vintage,
  image: e.image,
  addedAt: e.addedAt,
  blindRoom: e.blindRoom,
})

function setServer(entries: SavedWineEntry[]): void {
  serverList = entries.map(fromEntry)
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

async function syncAccount(): Promise<void> {
  const account = currentAccount()
  if (!account) {
    serverFor = null
    serverList = EMPTY
    return
  }
  if (serverFor === account.id) {
    return
  }
  serverFor = account.id
  const local = localSnapshot()
  try {
    if (local.length > 0) {
      setServer(await accountApi.importList(local.map((w) => ({ beverageId: w.id, blindRoom: w.blindRoom ?? null }))))
      clearLocal()
    } else {
      setServer(await accountApi.list())
    }
  } catch {
    serverFor = null
  }
}

function snapshot(): ListWine[] {
  return currentAccount() ? serverList : localSnapshot()
}

function subscribe(onChange: () => void): () => void {
  const onAuth = () => {
    void syncAccount()
    onChange()
  }
  ensureAuth()
  void syncAccount()
  window.addEventListener('storage', onChange)
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener(AUTH_EVENT, onAuth)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener(AUTH_EVENT, onAuth)
  }
}

/** Saves the toggle; false when it could not be saved (private mode, or the server said no) */
export async function toggleMyList(wine: NewListWine): Promise<boolean> {
  if (!currentAccount()) {
    return writeLocal(toggleWine(localSnapshot(), wine))
  }
  try {
    const existing = serverList.find((w) => sameEntry(w, wine))
    if (existing?.entryId !== undefined) {
      await accountApi.removeFromList(existing.entryId)
      setServer(await accountApi.list())
    } else {
      setServer(await accountApi.saveToList(wine.id, wine.blindRoom ?? null))
    }
    return true
  } catch {
    return false
  }
}

/** Called by the taster room when a blind tasting is over */
export function revealBlindRoom(roomCode: string): void {
  if (currentAccount()) {
    // The server reveals finished rooms whenever the list is read
    if (serverList.some((w) => w.blindRoom === roomCode)) {
      void accountApi.list().then(setServer, () => undefined)
    }
    return
  }
  const list = localSnapshot()
  if (list.some((w) => w.blindRoom === roomCode)) {
    writeLocal(revealBlind(list, roomCode))
  }
}

export async function removeFromMyList(entry: Pick<ListWine, 'id' | 'blindRoom' | 'entryId'>): Promise<void> {
  if (currentAccount() && entry.entryId !== undefined) {
    await accountApi.removeFromList(entry.entryId)
    serverList = serverList.filter((w) => w.entryId !== entry.entryId)
    window.dispatchEvent(new Event(CHANGE_EVENT))
    return
  }
  writeLocal(localSnapshot().filter((w) => !sameEntry(w, entry)))
}

export function useMyList(): ListWine[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY)
}
