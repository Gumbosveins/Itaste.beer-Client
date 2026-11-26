import { describe, expect, it } from 'vitest'
import { isMystery, parseList, revealBlind, toggleWine, vivinoUrl, type ListWine } from './myList'

const tignanello = { id: -173697416, name: 'Tignanello 2023', maker: 'Antinori', vintage: '2023', image: null }
const now = new Date('2026-11-25T12:00:00Z')

describe('toggleWine', () => {
  it('adds to the top and removes again', () => {
    const one = toggleWine([], tignanello, now)
    expect(one).toEqual([{ ...tignanello, addedAt: now.toISOString() }])
    expect(toggleWine(one, tignanello, now)).toEqual([])
  })
  it('does not change the list it was given', () => {
    const list: ListWine[] = []
    toggleWine(list, tignanello, now)
    expect(list).toEqual([])
  })
})

describe('parseList', () => {
  it('survives junk', () => {
    expect(parseList(null)).toEqual([])
    expect(parseList('not json')).toEqual([])
    expect(parseList('[{"id":"x"}, 3]')).toEqual([])
  })
  it('keeps valid wines', () => {
    const saved = toggleWine([], tignanello, now)
    expect(parseList(JSON.stringify(saved))).toEqual(saved)
  })
})

describe('blind tastings', () => {
  it('keeps a wine a mystery until its room is revealed', () => {
    const list = toggleWine(toggleWine([], { ...tignanello, blindRoom: 'KVLD' }, now), { ...tignanello, id: -1, blindRoom: 'ABCD' }, now)
    expect(list.filter(isMystery)).toHaveLength(2)
    const revealed = revealBlind(list, 'KVLD')
    expect(revealed.filter(isMystery).map((w) => w.blindRoom)).toEqual(['ABCD'])
    expect(list.filter(isMystery)).toHaveLength(2)
  })
  it('keeps a blind save apart from the same wine already on the list', () => {
    const known = toggleWine([], tignanello, now)
    const both = toggleWine(known, { ...tignanello, blindRoom: 'KVLD' }, now)
    expect(both).toHaveLength(2)
    expect(revealBlind(both, 'KVLD')).toHaveLength(1)
  })
})

describe('links', () => {
  it('links the Vivino vintage', () => {
    expect(vivinoUrl(tignanello)).toBe('https://www.vivino.com/wines/173697416')
  })
})
