import { useSyncExternalStore } from 'react'
import { caseLabel, formatMoney, unitLabel, vintageText, type Offer, type OfferSupplier, type Order } from './offers'

// The order cart: lines from supplier lists, kept in this browser until they are sent, one supplier at a time.

export interface CartLine {
  offer: Offer
  cases: number
}

export interface SupplierCart {
  supplier: OfferSupplier
  lines: CartLine[]
  total: number
  currency: string
}

const KEY = 'itaste:cart'
const EVENT = 'itaste:cart'
const EMPTY: CartLine[] = []

/** Adds cases to a line, or a new line; never more than the supplier has */
export function addLine(lines: readonly CartLine[], offer: Offer, cases: number): CartLine[] {
  const existing = lines.find((l) => l.offer.id === offer.id)
  if (existing) {
    return lines.map((l) => (l.offer.id === offer.id ? { offer, cases: Math.min(l.cases + cases, offer.casesAvailable) } : l))
  }
  return [...lines, { offer, cases: Math.min(cases, offer.casesAvailable) }]
}

export const setLineCases = (lines: readonly CartLine[], offerId: number, cases: number): CartLine[] =>
  lines.map((l) => (l.offer.id === offerId ? { ...l, cases: Math.max(1, Math.min(cases, l.offer.casesAvailable)) } : l))

export const removeLines = (lines: readonly CartLine[], offerIds: readonly number[]): CartLine[] => lines.filter((l) => !offerIds.includes(l.offer.id))

/** One cart per supplier, in the order they were first added */
export function bySupplier(lines: readonly CartLine[]): SupplierCart[] {
  const carts = new Map<string, SupplierCart>()
  for (const line of lines) {
    const slug = line.offer.supplier.slug
    const cart = carts.get(slug) ?? { supplier: line.offer.supplier, lines: [], total: 0, currency: line.offer.currency }
    carts.set(slug, { ...cart, lines: [...cart.lines, line], total: cart.total + line.offer.price * line.cases })
  }
  return [...carts.values()]
}

export const cartCount = (lines: readonly CartLine[]): number => lines.reduce((n, l) => n + l.cases, 0)

/** The one mail a person sends a supplier for everything ordered together */
export function basketEmail(orders: readonly Order[], from: string | null): { to: string; subject: string; body: string } {
  const first = orders[0]
  if (!first) {
    return { to: '', subject: '', body: '' }
  }
  const supplier = first.offer.supplier
  const total = orders.reduce((n, o) => n + o.total, 0)
  const lines = [`Hello ${supplier.name},`, '', 'I would like to order from your list:', '']
  for (const o of orders) {
    lines.push(`• ${o.cases} × ${vintageText(o.offer.vintage)} ${o.offer.listedName}, ${o.offer.format} (${caseLabel(o.offer)}), ${formatMoney(o.pricePerCase, o.currency)} per ${unitLabel(o.offer)}`)
  }
  lines.push('', `Total as listed: ${formatMoney(total, first.currency)}`)
  if (first.note) {
    lines.push('', first.note)
  }
  const delivery = first.currency === 'ISK' ? 'delivery' : 'shipping to Iceland'
  lines.push('', `Please confirm availability, ${delivery} and the final price.`, '', 'Best regards,', from ?? '')
  const count = orders.reduce((n, o) => n + o.cases, 0)
  return { to: first.supplierEmail ?? '', subject: `Order: ${count} from ${supplier.name}`, body: lines.join('\n') }
}

// Browser storage; the cart works for the visit even when storage is blocked

let lines: CartLine[] = load()

function load(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((l): l is CartLine => typeof l?.cases === 'number' && typeof l?.offer?.id === 'number') : EMPTY
  } catch {
    return EMPTY
  }
}

function save(next: CartLine[]): void {
  lines = next
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage blocked: keep the cart in memory for this visit
  }
  window.dispatchEvent(new Event(EVENT))
}

export const cart = {
  add: (offer: Offer, cases: number): void => save(addLine(lines, offer, cases)),
  setCases: (offerId: number, cases: number): void => save(setLineCases(lines, offerId, cases)),
  remove: (offerIds: readonly number[]): void => save(removeLines(lines, offerIds)),
}

function subscribe(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      lines = load()
      onChange()
    }
  }
  window.addEventListener(EVENT, onChange)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener('storage', onStorage)
  }
}

export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, () => lines, () => EMPTY)
}
