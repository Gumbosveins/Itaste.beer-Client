import { describe, expect, it } from 'vitest'
import { detectBrand } from './brand'

describe('detectBrand', () => {
  it('follows the domain', () => {
    expect(detectBrand('itaste.wine', '', null)).toBe('wine')
    expect(detectBrand('www.itaste.wine', '', 'beer')).toBe('wine')
    expect(detectBrand('itaste.beer', '', 'wine')).toBe('beer')
  })
  it('lets the query override the domain', () => {
    expect(detectBrand('itaste.beer', '?brand=wine', null)).toBe('wine')
  })
  it('falls back to the stored choice, then beer', () => {
    expect(detectBrand('localhost', '', 'wine')).toBe('wine')
    expect(detectBrand('localhost', '?brand=gin', null)).toBe('beer')
  })
})
