import { describe, expect, it } from 'vitest'
import { inviteLink, personName, timeAgo } from './friends'

describe('friends', () => {
  it('builds the invite link', () => {
    expect(inviteLink('abc234xyz9', 'https://itaste.wine')).toBe('https://itaste.wine/friends/join/abc234xyz9')
  })
  it('names people without a name', () => {
    expect(personName({ name: '  ' })).toBe('A friend')
    expect(personName({ name: 'Ingi' })).toBe('Ingi')
  })
  it('says how long ago', () => {
    const now = new Date('2026-11-28T12:00:00Z')
    expect(timeAgo('2026-11-28T11:59:40Z', now)).toBe('just now')
    expect(timeAgo('2026-11-28T11:15:00Z', now)).toBe('45 min ago')
    expect(timeAgo('2026-11-28T09:00:00Z', now)).toBe('3 h ago')
    expect(timeAgo('2026-11-27T10:00:00Z', now)).toBe('yesterday')
    expect(timeAgo('2026-11-02T10:00:00Z', now)).toBe('2 Nov')
  })
})
