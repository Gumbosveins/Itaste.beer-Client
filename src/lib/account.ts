import { useSyncExternalStore } from 'react'
import type { CellarDetails, CellarWine } from './cellar'
import type { FriendsInfo, Person, PersonResult, PersonStatus, WineShare } from './friends'
import type { WineSearchResult } from './types'
import type { Offer, OfferIndexEntry, Order, Supplier, SupplierSummary } from './offers'

// Accounts live on itaste.wine itself: /api is passed through to the API by Caddy (and by Vite locally), so the
// session cookie is first party and Safari keeps it.

export type Feature = 'ordering' | 'pairing'

export interface Account {
  id: string
  email: string | null
  name: string | null
  avatarUrl: string | null
  /** Beta features this account can see */
  features: Feature[]
  /** People waiting for this account to answer their friend request */
  friendRequests: Person[]
}

export interface AuthConfig {
  googleClientId: string | null
  appleServicesId: string | null
  devLogin: boolean
  emailLogin: boolean
}

export interface LabelReading {
  winery: string | null
  wine: string | null
  vintage: string | null
  region: string | null
  country: string | null
  query: string
}

export interface LabelScan {
  label: LabelReading | null
  results: WineSearchResult[]
}

export interface SavedWineEntry {
  id: number
  beverageId: number
  blindRoom: string | null
  addedAt: string
  name: string | null
  maker: string | null
  vintage: string | null
  image: string | null
}

export interface WineStyle {
  style: string
  why: string
}

export interface DishPairing {
  summary: string
  styles: WineStyle[]
  fromCellar: { cellarId: number; why: string }[]
  tip: string
}

export interface WinePairing {
  dishes: { dish: string; why: string }[]
  tip: string
}

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData
  const res = await fetch(`/api/${path}`, {
    ...init,
    credentials: 'same-origin',
    headers: isForm ? init.headers : { 'Content-Type': 'application/json', ...init.headers },
  })
  if (!res.ok) {
    const text = await res.text()
    let message = text || `Request failed (${res.status})`
    try {
      const parsed: unknown = JSON.parse(text)
      if (typeof parsed === 'string') {
        message = parsed
      }
    } catch {
      // plain text
    }
    throw new ApiError(message, res.status)
  }
  if (res.status === 204) {
    return undefined as T
  }
  return (await res.json()) as T
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const accountApi = {
  config: () => call<AuthConfig>('Auth/Config'),
  nonce: () => call<{ nonce: string }>('Auth/Nonce'),
  me: () => call<Account | undefined>('Auth/Me'),
  google: (idToken: string) => call<Account>('Auth/Google', json('POST', { idToken })),
  apple: (idToken: string, name: string | null) => call<Account>('Auth/Apple', json('POST', { idToken, name })),
  dev: (email: string, name: string) => call<Account>('Auth/Dev', json('POST', { email, name })),
  emailStart: (email: string, name: string, next: string, wine: boolean) =>
    call<void>('Auth/EmailStart', json('POST', { email, name, next, wine })),
  emailLink: (token: string) => call<Account>('Auth/EmailLink', json('POST', { token })),
  emailCode: (email: string, code: string) => call<Account>('Auth/EmailCode', json('POST', { email, code })),
  signOut: () => call<void>('Auth/SignOut', { method: 'POST' }),
  deleteAccount: () => call<void>('Auth/Account', { method: 'DELETE' }),

  cellar: () => call<CellarWine[]>('Cellar'),
  addToCellar: (wineId: number, vintageId: number, details: CellarDetails) =>
    call<CellarWine>('Cellar', json('POST', { wineId, vintageId, details })),
  updateCellar: (id: number, details: CellarDetails) => call<CellarWine>(`Cellar/${id}`, json('PUT', details)),
  removeFromCellar: (id: number) => call<void>(`Cellar/${id}`, { method: 'DELETE' }),
  drinkOne: (id: number) => call<CellarWine>(`Cellar/${id}/Drink`, { method: 'POST' }),
  undrink: (id: number) => call<CellarWine>(`Cellar/${id}/Undrink`, { method: 'POST' }),
  scan: (photo: Blob) => {
    const form = new FormData()
    form.append('photo', photo, 'label.jpg')
    return call<LabelScan>('Cellar/Scan', { method: 'POST', body: form })
  },

  pairDish: (dish: string) => call<DishPairing>('Pairing/Dish', json('POST', { dish })),
  pairWine: (cellarId: number) => call<WinePairing>(`Pairing/Wine/${cellarId}`, { method: 'POST' }),

  suppliers: () => call<SupplierSummary[]>('Suppliers'),
  supplier: (slug: string) => call<Supplier>(`Suppliers/${encodeURIComponent(slug)}`),
  offerIndex: () => call<OfferIndexEntry[]>('Offers/Index'),
  offers: (by: { beverageId: number } | { wineId: number }) =>
    call<Offer[]>(`Offers?${'beverageId' in by ? `beverageId=${by.beverageId}` : `wineId=${by.wineId}`}`),
  orders: () => call<Order[]>('Orders'),
  order: (offerId: number, cases: number, note: string | null) => call<Order>('Orders', json('POST', { offerId, cases, note })),
  friends: () => call<FriendsInfo>('Friends'),
  resetInvite: async () => (await call<{ inviteCode: string }>('Friends/Invite/Reset', { method: 'POST' })).inviteCode,
  inviter: (code: string) => call<Person>(`Friends/Invite/${encodeURIComponent(code)}`),
  joinFriend: (code: string) => call<Person>(`Friends/Join/${encodeURIComponent(code)}`, { method: 'POST' }),
  unfriend: (id: string) => call<void>(`Friends/${id}`, { method: 'DELETE' }),
  feed: () => call<WineShare[]>('Friends/Feed'),
  searchPeople: (q: string) => call<PersonResult[]>(`Friends/Search?q=${encodeURIComponent(q)}`),
  requestFriend: async (id: string) => (await call<{ status: PersonStatus }>(`Friends/Requests/${id}`, { method: 'POST' })).status,
  acceptFriend: (id: string) => call<void>(`Friends/Requests/${id}/Accept`, { method: 'POST' }),
  dropRequest: (id: string) => call<void>(`Friends/Requests/${id}`, { method: 'DELETE' }),
  shareWine: (beverageId: number, recommend: boolean, note: string | null) => call<WineShare>('Friends/Shares', json('POST', { beverageId, recommend, note })),
  unshare: (id: number) => call<void>(`Friends/Shares/${id}`, { method: 'DELETE' }),
  orderBasket: (lines: { offerId: number; cases: number }[], note: string | null) => call<Order[]>('Orders/Basket', json('POST', { lines, note })),
  cancelOrder: (id: number) => call<void>(`Orders/${id}/Cancel`, { method: 'POST' }),

  list: () => call<SavedWineEntry[]>('List'),
  saveToList: (beverageId: number, blindRoom: string | null) => call<SavedWineEntry[]>('List', json('POST', { beverageId, blindRoom })),
  importList: (wines: { beverageId: number; blindRoom: string | null }[]) => call<SavedWineEntry[]>('List/Import', json('POST', wines)),
  removeFromList: (id: number) => call<void>(`List/${id}`, { method: 'DELETE' }),
}

// Who is signed in, shared by every component

export type AuthState = { status: 'loading' } | { status: 'signedOut' } | { status: 'signedIn'; account: Account }

export const AUTH_EVENT = 'itaste:auth'
let state: AuthState = { status: 'loading' }
let started = false

function setState(next: AuthState): void {
  state = next
  window.dispatchEvent(new Event(AUTH_EVENT))
}

/** Asks the API who is signed in; safe to call many times */
export async function refreshAccount(): Promise<void> {
  try {
    const me = await accountApi.me()
    setState(me ? { status: 'signedIn', account: me } : { status: 'signedOut' })
  } catch {
    setState({ status: 'signedOut' })
  }
}

export function signedIn(account: Account): void {
  setState({ status: 'signedIn', account })
}

export async function signOut(): Promise<void> {
  await accountApi.signOut()
  setState({ status: 'signedOut' })
}

export async function deleteAccount(): Promise<void> {
  await accountApi.deleteAccount()
  setState({ status: 'signedOut' })
}

/** Starts the first who am I check; anything that depends on the account calls this */
export function ensureAuth(): void {
  if (!started) {
    started = true
    void refreshAccount()
  }
}

function subscribe(onChange: () => void): () => void {
  ensureAuth()
  window.addEventListener(AUTH_EVENT, onChange)
  return () => window.removeEventListener(AUTH_EVENT, onChange)
}

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, () => state, () => state)
}

export const currentAccount = (): Account | null => (state.status === 'signedIn' ? state.account : null)

export const hasFeature = (account: Account | null, feature: Feature): boolean => Boolean(account?.features?.includes(feature))

/** True when the signed in person has this beta feature */
export function useFeature(feature: Feature): boolean {
  const auth = useAuth()
  return auth.status === 'signedIn' && hasFeature(auth.account, feature)
}

/** How many friend requests wait for an answer; 0 when signed out */
export function useFriendRequestCount(): number {
  const auth = useAuth()
  return auth.status === 'signedIn' ? (auth.account.friendRequests?.length ?? 0) : 0
}

export const firstName = (account: Account): string => account.name?.split(' ')[0] || account.email?.split('@')[0] || 'you'
