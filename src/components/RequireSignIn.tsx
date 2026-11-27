import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Spinner } from './ui'
import { useAuth, type Account } from '../lib/account'

/** Renders children for a signed in person and sends everyone else to sign in, then back here */
export function RequireSignIn({ children }: { children: (account: Account) => ReactNode }) {
  const auth = useAuth()
  const location = useLocation()
  if (auth.status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-foam text-pink">
        <Spinner className="h-8 w-8" />
      </div>
    )
  }
  if (auth.status === 'signedOut') {
    return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  return <>{children(auth.account)}</>
}
