import { describe, expect, it } from 'vitest'
import { MAX_NOTES, TASTING_NOTES, toggleNote } from './tastingNotes'

describe('toggleNote', () => {
  it('adds and removes a note', () => {
    expect(toggleNote([], 'Oak')).toEqual(['Oak'])
    expect(toggleNote(['Oak', 'Cherry'], 'Oak')).toEqual(['Cherry'])
  })
  it('stops at the limit', () => {
    const full = TASTING_NOTES.slice(0, MAX_NOTES)
    expect(toggleNote(full, 'Mineral')).toEqual(full)
  })
})
