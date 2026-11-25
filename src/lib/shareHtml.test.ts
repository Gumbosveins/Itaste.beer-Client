import { describe, expect, it } from 'vitest'
import { wineHtml } from '../../shareHtml'
import html from '../../index.html?raw'

describe('wineHtml', () => {
  it('swaps every beer share tag for the wine one', () => {
    const wine = wineHtml(html)
    expect(wine).toContain('<title>iTaste.wine')
    expect(wine).toContain('https://itaste.wine/wine/og.png')
    expect(wine).not.toMatch(/itaste\.beer|iTaste\.beer/)
  })
  it('fails loudly when index.html drifts', () => {
    expect(() => wineHtml('<html></html>')).toThrow(/wine.html/)
  })
})
