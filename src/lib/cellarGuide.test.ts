import { describe, expect, it } from 'vitest'
import { emptyDetails, type CellarWine } from './cellar'
import { doneCount, firstOpenStep, guideSteps } from './cellarGuide'
import type { Beer } from './types'

const wine = (extra: Partial<CellarWine> = {}): CellarWine => ({
  ...emptyDetails(),
  id: 1,
  addedAt: '2026-11-28T00:00:00Z',
  wine: { id: -1, name: 'Tignanello' } as Beer,
  drunk: 0,
  lastDrunkAt: null,
  ...extra,
})

describe('cellar guide', () => {
  it('starts at adding wine', () => {
    const steps = guideSteps({ cellar: [], shared: null, friends: null })
    expect(doneCount(steps)).toBe(0)
    expect(firstOpenStep(steps)).toBe(0)
  })

  it('ticks off what the person has really done', () => {
    const steps = guideSteps({ cellar: [wine({ drinkFrom: 2027 }), wine({ drunk: 1 })], shared: false, friends: 0 })
    expect(steps.map((s) => s.done)).toEqual([true, true, true, false, false])
    expect(firstOpenStep(steps)).toBe(3)
  })

  it('rests on the last step when everything is done', () => {
    const steps = guideSteps({ cellar: [wine({ drinkUntil: 2030, drunk: 2 })], shared: true, friends: 3 })
    expect(doneCount(steps)).toBe(5)
    expect(firstOpenStep(steps)).toBe(4)
  })
})
