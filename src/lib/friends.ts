import type { Beer } from './types'

// Friends: an invite link makes two accounts friends, and friends see the wines each other recommend or warn about.

export interface Person {
  id: string
  name: string | null
  avatarUrl: string | null
}

export interface Friend extends Person {
  since: string
}

export interface FriendsInfo {
  inviteCode: string
  friends: Friend[]
  /** People who asked to be my friend */
  incoming: Person[]
  /** People I asked */
  outgoing: Person[]
}

export type PersonStatus = 'none' | 'friend' | 'requested' | 'incoming'

export interface PersonResult extends Person {
  status: PersonStatus
}

export const MIN_SEARCH = 2

export interface WineShare {
  id: number
  mine: boolean
  from: Person
  recommend: boolean
  note: string | null
  createdAt: string
  wine: Beer
}

export const MAX_SHARE_NOTE = 500

export const inviteLink = (code: string, origin: string = window.location.origin): string => `${origin}/friends/join/${code}`

/** "Gumbo", or "A friend" when the account has no name */
export const personName = (p: Pick<Person, 'name'>): string => p.name?.trim() || 'A friend'

/** "2 h ago", "3 days ago", "12 Nov" */
export function timeAgo(iso: string, now: Date = new Date()): string {
  const minutes = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000))
  if (minutes < 1) {
    return 'just now'
  }
  if (minutes < 60) {
    return `${minutes} min ago`
  }
  const hours = Math.round(minutes / 60)
  if (hours < 24) {
    return `${hours} h ago`
  }
  const days = Math.round(hours / 24)
  if (days < 7) {
    return days === 1 ? 'yesterday' : `${days} days ago`
  }
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

/** Shares the invite with the phone's share sheet, or copies it; false when neither worked */
export async function sendInvite(code: string, from: string | null): Promise<'shared' | 'copied' | false> {
  const url = inviteLink(code)
  const text = `${from ?? 'A friend'} wants to share wines with you on iTaste.wine`
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: 'iTaste.wine', text, url })
      return 'shared'
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === 'AbortError') {
        return false
      }
    }
  }
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return false
  }
}
