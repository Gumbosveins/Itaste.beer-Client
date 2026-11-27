import { useSyncExternalStore } from 'react'
import { AUTH_EVENT, accountApi, currentAccount, ensureAuth, hasFeature } from './account'

// Supplier price lists and orders (beta: ordering). Prices are per case of unitsPerCase units.

export interface SupplierSummary {
  slug: string
  name: string
  city: string | null
  country: string | null
  currency: string
  listName: string | null
  listDate: string | null
  offers: number
  wines: number
  fromPerBottle: number | null
}

export interface OfferSupplier {
  slug: string
  name: string
  city: string | null
  currency: string
  scoreSource: string | null
}

export interface Offer {
  id: number
  beverageId: number
  vivinoWineId: number
  listedName: string
  wine: string | null
  winery: string | null
  region: string | null
  image: string | null
  vintage: number
  format: string
  litres: number | null
  unitsPerCase: number
  caseType: string | null
  casesAvailable: number
  score: string | null
  price: number
  pricePerUnit: number
  currency: string
  supplier: OfferSupplier
}

export interface Supplier extends Omit<SupplierSummary, 'offers' | 'wines' | 'fromPerBottle'> {
  email: string | null
  phone: string | null
  website: string | null
  description: string | null
  priceTerms: string | null
  scoreSource: string | null
  offers: Offer[]
}

export interface OfferIndexEntry {
  beverageId: number
  vivinoWineId: number
  offers: number
  fromPerUnit: number
  currency: string
}

export interface Order {
  id: number
  cases: number
  note: string | null
  status: 'Requested' | 'Cancelled'
  pricePerCase: number
  total: number
  currency: string
  createdAt: string
  offer: Offer
  supplierEmail: string | null
  /** Lines ordered together from the cart share one basket */
  basketId: string | null
}

/** £4,950 or 12.990 kr. */
export function formatMoney(amount: number, currency: string): string {
  if (currency === 'ISK') {
    return `${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} kr.`
  }
  const whole = Number.isInteger(amount) || amount >= 1000
  try {
    return new Intl.NumberFormat('en-GB', { style: 'currency', currency, maximumFractionDigits: whole ? 0 : 2, minimumFractionDigits: whole ? 0 : 2 }).format(amount)
  } catch {
    return `${amount.toFixed(whole ? 0 : 2)} ${currency}`
  }
}

/** What a supplier sends as stock when it does not publish stock levels */
export const OPEN_STOCK = 999

/** "2019", or "NV" for a wine without a vintage (sent as 0) */
export const vintageText = (vintage: number): string => (vintage > 0 ? String(vintage) : 'NV')

/** "2 available", or null when the supplier does not publish stock */
export const stockText = (offer: Pick<Offer, 'casesAvailable'>): string | null =>
  offer.casesAvailable >= OPEN_STOCK ? null : `${offer.casesAvailable} available`

/** Merchants abroad quote in bond; Icelandic importers quote their krónur list price */
export const inBond = (offer: Pick<Offer, 'currency'>): boolean => offer.currency !== 'ISK'

/** "1.5 L", "18 L" */
export const formatLitres = (litres: number | null): string => (litres === null ? '' : `${Number(litres.toFixed(2))} L`)

/** "6 × 1.5 L", or "1.5 L" for a single unit */
export function caseLabel(offer: Pick<Offer, 'unitsPerCase' | 'litres'>): string {
  const size = formatLitres(offer.litres)
  return offer.unitsPerCase > 1 ? `${offer.unitsPerCase} × ${size}` : size
}

/** One unit of the format: "magnum", "double magnum", "bottle" */
export const formatUnit = (offer: Pick<Offer, 'format'>): string => (offer.format ? offer.format.toLowerCase() : 'bottle')

/** What one priced unit is called: "case of 6", "magnum" */
export const unitLabel = (offer: Pick<Offer, 'unitsPerCase' | 'format'>): string =>
  offer.unitsPerCase > 1 ? `case of ${offer.unitsPerCase}` : formatUnit(offer)

/** Bottle drawing height, from a standard 75 cl bottle up to an 18 L Melchior, on a gentle log scale */
export function bottleScale(litres: number | null): number {
  const l = Math.max(0.375, litres ?? 0.75)
  return Math.min(1, 0.45 + 0.19 * Math.log2(l / 0.75))
}

export type OfferSort = 'vintage' | 'oldest' | 'priceLow' | 'priceHigh' | 'score'

const scoreValue = (score: string | null): number => Number.parseFloat(score ?? '') || 0

export function sortOffers(offers: readonly Offer[], sort: OfferSort): Offer[] {
  const by: Record<OfferSort, (a: Offer, b: Offer) => number> = {
    vintage: (a, b) => b.vintage - a.vintage,
    oldest: (a, b) => a.vintage - b.vintage,
    priceLow: (a, b) => a.pricePerUnit - b.pricePerUnit,
    priceHigh: (a, b) => b.pricePerUnit - a.pricePerUnit,
    score: (a, b) => scoreValue(b.score) - scoreValue(a.score),
  }
  return [...offers].sort(by[sort])
}

export function filterOffers(offers: readonly Offer[], format: string | null, query: string): Offer[] {
  const q = query.trim().toLowerCase()
  return offers.filter(
    (o) =>
      (!format || o.format === format) &&
      (!q || `${o.winery ?? ''} ${o.wine ?? ''} ${o.listedName} ${vintageText(o.vintage)} ${o.region ?? ''}`.toLowerCase().includes(q)),
  )
}

/** Formats in bottle size order, with how many offers each has */
export function formatCounts(offers: readonly Offer[]): { format: string; litres: number | null; count: number }[] {
  const map = new Map<string, { format: string; litres: number | null; count: number }>()
  for (const o of offers) {
    const entry = map.get(o.format) ?? { format: o.format, litres: o.litres, count: 0 }
    map.set(o.format, { ...entry, count: entry.count + 1 })
  }
  return [...map.values()].sort((a, b) => (a.litres ?? 0) - (b.litres ?? 0))
}

/** The mail a person sends the supplier after saving an order request */
export function orderEmail(order: Order, from: string | null): { to: string; subject: string; body: string } {
  const o = order.offer
  const lines = [
    `Hello ${o.supplier.name},`,
    '',
    'I would like to order from your list:',
    '',
    `${vintageText(o.vintage)} ${o.listedName}, ${o.format} (${caseLabel(o)}${o.caseType ? ` ${o.caseType}` : ''})`,
    `${order.cases} × ${formatMoney(order.pricePerCase, order.currency)} = ${formatMoney(order.total, order.currency)} (${unitLabel(o)}, as listed)`,
  ]
  if (order.note) {
    lines.push('', order.note)
  }
  const delivery = inBond(o) ? 'shipping to Iceland' : 'delivery'
  lines.push('', `Please confirm availability, ${delivery} and the final price.`, '', 'Best regards,', from ?? '')
  return {
    to: order.supplierEmail ?? '',
    subject: `Order: ${vintageText(o.vintage)} ${o.listedName} ${o.format} × ${order.cases}`,
    body: lines.join('\n'),
  }
}

export const mailtoLink = ({ to, subject, body }: { to: string; subject: string; body: string }): string =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

// Which wines can be ordered, loaded once for the signed in beta account

const EMPTY = new Map<number, OfferIndexEntry>()
let index: Map<number, OfferIndexEntry> = EMPTY
let indexFor: string | null = null
const INDEX_EVENT = 'itaste:offers'

async function syncIndex(): Promise<void> {
  const account = currentAccount()
  if (!account || !hasFeature(account, 'ordering')) {
    indexFor = null
    if (index !== EMPTY) {
      index = EMPTY
      window.dispatchEvent(new Event(INDEX_EVENT))
    }
    return
  }
  if (indexFor === account.id) {
    return
  }
  indexFor = account.id
  try {
    const entries = await accountApi.offerIndex()
    index = new Map(entries.map((e) => [e.beverageId, e]))
  } catch {
    indexFor = null
    index = EMPTY
  }
  window.dispatchEvent(new Event(INDEX_EVENT))
}

function subscribe(onChange: () => void): () => void {
  const onAuth = () => {
    void syncIndex()
    onChange()
  }
  ensureAuth()
  void syncIndex()
  window.addEventListener(INDEX_EVENT, onChange)
  window.addEventListener(AUTH_EVENT, onAuth)
  return () => {
    window.removeEventListener(INDEX_EVENT, onChange)
    window.removeEventListener(AUTH_EVENT, onAuth)
  }
}

/** Beverage id to what suppliers offer of it; empty unless the account has the ordering beta */
export function useOfferIndex(): Map<number, OfferIndexEntry> {
  return useSyncExternalStore(subscribe, () => index, () => EMPTY)
}
