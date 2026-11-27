import { describe, expect, it } from 'vitest'
import { addLine, basketEmail, bySupplier, cartCount, removeLines, setLineCases } from './cart'
import type { Offer, Order } from './offers'

const supplier = (slug: string) => ({ slug, name: slug.toUpperCase(), city: null, currency: 'ISK', scoreSource: null })

const offer = (id: number, slug = 'rjc', extra: Partial<Offer> = {}): Offer =>
  ({
    id,
    listedName: `Wine ${id}`,
    vintage: 2020,
    format: 'Bottle',
    litres: 0.75,
    unitsPerCase: 1,
    casesAvailable: 5,
    price: 1000,
    currency: 'ISK',
    supplier: supplier(slug),
    ...extra,
  }) as Offer

describe('cart lines', () => {
  it('adds up the same wine and stops at the stock', () => {
    const once = addLine([], offer(1), 2)
    const twice = addLine(once, offer(1), 4)
    expect(twice).toHaveLength(1)
    expect(twice[0].cases).toBe(5)
  })
  it('keeps at least one case and drops lines', () => {
    const lines = addLine(addLine([], offer(1), 2), offer(2), 1)
    expect(setLineCases(lines, 1, 0)[0].cases).toBe(1)
    expect(removeLines(lines, [1]).map((l) => l.offer.id)).toEqual([2])
    expect(cartCount(lines)).toBe(3)
  })
  it('splits the cart by supplier with totals', () => {
    const lines = [{ offer: offer(1), cases: 2 }, { offer: offer(2, 'wilkinson', { price: 500, currency: 'GBP' }), cases: 1 }, { offer: offer(3), cases: 1 }]
    const carts = bySupplier(lines)
    expect(carts.map((c) => [c.supplier.slug, c.lines.length, c.total])).toEqual([
      ['rjc', 2, 3000],
      ['wilkinson', 1, 500],
    ])
  })
})

describe('basketEmail', () => {
  it('lists every line in one mail', () => {
    const order = (id: number, cases: number): Order =>
      ({ id, cases, note: 'Friday please', pricePerCase: 1000, total: cases * 1000, currency: 'ISK', offer: offer(id), supplierEmail: 'rjc@rjc.is' }) as Order
    const mail = basketEmail([order(1, 2), order(2, 1)], 'Gumbo')
    expect(mail.to).toBe('rjc@rjc.is')
    expect(mail.subject).toBe('Order: 3 from RJC')
    expect(mail.body).toContain('• 2 × 2020 Wine 1')
    expect(mail.body).toContain('• 1 × 2020 Wine 2')
    expect(mail.body).toContain('Total as listed: 3.000 kr.')
    expect(mail.body).toContain('Friday please')
  })
})
