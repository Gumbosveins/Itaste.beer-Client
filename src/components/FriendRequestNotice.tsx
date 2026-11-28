import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { useAuth } from '../lib/account'
import { personName } from '../lib/friends'

const SEEN_KEY = 'itaste:friendRequestsSeen'
const NOTICE_MS = 12000

/** Tells a person about new friend requests as soon as they are signed in, once per set of requests */
export function FriendRequestNotice() {
  const auth = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const requests = auth.status === 'signedIn' ? (auth.account.friendRequests ?? []) : []
  const key = requests.map((r) => r.id).join(',')

  useEffect(() => {
    if (!key || pathname.startsWith('/friends')) {
      return
    }
    if (readSeen() === key) {
      return
    }
    writeSeen(key)
    const first = requests[0]
    const message = requests.length === 1 && first ? `${personName(first)} wants to be your friend` : `${requests.length} friend requests are waiting`
    toast(message, { duration: NOTICE_MS, action: { label: 'See', onClick: () => navigate('/friends') } })
    // Only a new set of requests should notify again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return null
}

function readSeen(): string | null {
  try {
    return window.sessionStorage.getItem(SEEN_KEY)
  } catch {
    return null
  }
}

function writeSeen(value: string): void {
  try {
    window.sessionStorage.setItem(SEEN_KEY, value)
  } catch {
    // Storage blocked: the notice may show again on the next page load, which is fine
  }
}
