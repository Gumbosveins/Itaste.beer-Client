import { describe, expect, it } from 'vitest'
import { OPEN_STOCK, bottleScale, caseLabel, filterOffers, formatCounts, formatMoney, inBond, orderEmail, sortOffers, stockText, vintageText, type Offer, type Order } from './offers'

const offer = (id: number, extra: Partial<Offer> = {}): Offer => ({
  id,
  beverageId: -id,
  vivinoWineId: 1,
  listedName: 'Palmer',
  wine: 'Grand Vin',
  winery: 'Chateau Palmer',
  region: 'Margaux',
  image: null,
  vintage: 2018,
  format: 'Magnum',
  litres: 1.5,
  unitsPerCase: 3,
  caseType: 'OWC',
  casesAvailable: 2,
  score: '97',
  price: 1275,
  pricePerUnit: 425,
  currency: 'GBP',
  supplier: { slug: 'wilkinson', name: 'Wilkinson Vintners', city: 'London', currency: 'GBP', scoreSource: 'Robert Parker' },
  ...extra,
})

describe('formatMoney', () => {
  it('formats pounds and kronur', () => {
    expect(formatMoney(4950, 'GBP')).toBe('£4,950')
    expect(formatMoney(166.67, 'GBP')).toBe('£166.67')
    expect(formatMoney(12990, 'ISK')).toBe('12.990 kr.')
  })
})

describe('labels', () => {
  it('describes the case', () => {
    expect(caseLabel(offer(1))).toBe('3 × 1.5 L')
    expect(caseLabel(offer(1, { unitsPerCase: 1, litres: 18 }))).toBe('18 L')
  })
  it('scales bottles from a standard bottle to a Melchior', () => {
    expect(bottleScale(0.75)).toBeCloseTo(0.45)
    expect(bottleScale(1.5)).toBeGreaterThan(bottleScale(0.75))
    expect(bottleScale(18)).toBe(1)
  })
})

describe('sorting and filtering', () => {
  const offers = [
    offer(1, { vintage: 1982, pricePerUnit: 2000, score: '100', format: 'Magnum' }),
    offer(2, { vintage: 2020, pricePerUnit: 130, score: '92+', format: 'Imperiale', litres: 6, listedName: 'Batailley' }),
    offer(3, { vintage: 2005, pricePerUnit: 600, score: null, format: 'Magnum' }),
  ]
  it('sorts', () => {
    expect(sortOffers(offers, 'vintage').map((o) => o.id)).toEqual([2, 3, 1])
    expect(sortOffers(offers, 'priceLow').map((o) => o.id)).toEqual([2, 3, 1])
    expect(sortOffers(offers, 'score').map((o) => o.id)).toEqual([1, 2, 3])
  })
  it('filters by format and text', () => {
    expect(filterOffers(offers, 'Magnum', '').map((o) => o.id)).toEqual([1, 3])
    expect(filterOffers(offers, null, 'batai').map((o) => o.id)).toEqual([2])
    expect(filterOffers(offers, null, '1982').map((o) => o.id)).toEqual([1])
  })
  it('counts formats from small to large', () => {
    expect(formatCounts(offers)).toEqual([
      { format: 'Magnum', litres: 1.5, count: 2 },
      { format: 'Imperiale', litres: 6, count: 1 },
    ])
  })
})

describe('orderEmail', () => {
  it('writes the order for the supplier', () => {
    const order: Order = { id: 9, cases: 2, note: 'For a wedding', status: 'Requested', pricePerCase: 1275, total: 2550, currency: 'GBP', createdAt: '', offer: offer(1), supplierEmail: 'wine@example.com', basketId: null }
    const mail = orderEmail(order, 'Gumbo')
    expect(mail.to).toBe('wine@example.com')
    expect(mail.subject).toBe('Order: 2018 Palmer Magnum × 2')
    expect(mail.body).toContain('2 × £1,275 = £2,550 (case of 3, as listed)')
    expect(orderEmail({ ...order, offer: offer(2, { unitsPerCase: 1 }) }, null).body).toContain('(magnum, as listed)')
    expect(mail.body).toContain('For a wedding')
  })
})

describe('Icelandic supplier lines', () => {
  it('shows NV for a wine without a vintage', () => {
    expect(vintageText(0)).toBe('NV')
    expect(vintageText(2019)).toBe('2019')
  })

  it('hides the stock count when the supplier does not publish stock', () => {
    expect(stockText({ casesAvailable: OPEN_STOCK })).toBeNull()
    expect(stockText({ casesAvailable: 2 })).toBe('2 available')
  })

  it('quotes krónur prices outside bond', () => {
    expect(inBond({ currency: 'ISK' })).toBe(false)
    expect(inBond({ currency: 'GBP' })).toBe(true)
  })
})
