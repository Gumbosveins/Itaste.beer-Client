import type { CellarWine } from './cellar'

// The step by step guide on My cellar. Each step is done when the person has really done it.

export type GuideStepId = 'add' | 'window' | 'drink' | 'share' | 'friends'

export interface GuideStep {
  id: GuideStepId
  done: boolean
}

export interface GuideFacts {
  cellar: readonly CellarWine[]
  /** Has this person told friends about a wine; null while unknown */
  shared: boolean | null
  /** How many friends; null while unknown */
  friends: number | null
}

export const GUIDE_ORDER: readonly GuideStepId[] = ['add', 'window', 'drink', 'share', 'friends']

export function guideSteps({ cellar, shared, friends }: GuideFacts): GuideStep[] {
  const done: Record<GuideStepId, boolean> = {
    add: cellar.length > 0,
    window: cellar.some((c) => c.drinkFrom !== null || c.drinkUntil !== null),
    drink: cellar.some((c) => c.drunk > 0),
    share: shared === true,
    friends: (friends ?? 0) > 0,
  }
  return GUIDE_ORDER.map((id) => ({ id, done: done[id] }))
}

/** Where the guide opens: the first step not done yet, or the last one when all are done */
export function firstOpenStep(steps: readonly GuideStep[]): number {
  const open = steps.findIndex((s) => !s.done)
  return open === -1 ? steps.length - 1 : open
}

export const doneCount = (steps: readonly GuideStep[]): number => steps.filter((s) => s.done).length
