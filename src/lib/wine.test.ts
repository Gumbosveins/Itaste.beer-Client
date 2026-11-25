import { describe, expect, it } from 'vitest'
import { formatCount, vintageLabel, wineBeverageId, wineLine } from './wine'

describe('wine helpers', () => {
  it('negates vintage ids', () => {
    expect(wineBeverageId(1906584)).toBe(-1906584)
  })
  it('labels non vintage bottlings', () => {
    expect(vintageLabel('U.V.')).toBe('NV')
    expect(vintageLabel('2021')).toBe('2021')
  })
  it('shortens big counts', () => {
    expect(formatCount(182694)).toBe('183k')
    expect(formatCount(57)).toBe('57')
  })
  it('joins region, country and grapes, skipping blanks', () => {
    expect(wineLine({ vintage: '2021', region: 'Toscana', country: 'Italy', grapes: 'Sangiovese', rating: 4.5, ratingsCount: 10 })).toBe('Toscana, Italy · Sangiovese')
    expect(wineLine({ vintage: null, region: '', country: 'France', grapes: '', rating: 0, ratingsCount: 0 })).toBe('France')
  })
})
