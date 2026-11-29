import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Button, TopBar } from '../components/ui'
import { accountApi, signedIn } from '../lib/account'
import { safeNext } from './SignIn'

/**
 * Where the emailed link lands. Signing in waits for a tap, because mail scanners open links
 * on their own and would otherwise use up the one time link before the person gets there.
 */
export default function EmailLink() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const next = safeNext(params.get('next'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(token ? null : 'This sign in link is not complete.')

  const go = async () => {
    setBusy(true)
    try {
      signedIn(await accountApi.emailLink(token))
      navigate(next, { replace: true })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Sign in failed')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Sign in" />
      <main className="mx-auto flex max-w-md flex-col gap-6 px-4 pb-16 pt-10">
        <h1 className="font-display text-5xl leading-none">Almost there</h1>
        <section className="panel flex flex-col gap-4 p-6">
          {error ? (
            <>
              <p className="text-muted">{error}</p>
              <Link to={`/signin?next=${encodeURIComponent(next)}`} className="font-semibold text-pink">Send a new code</Link>
            </>
          ) : (
            <Button type="button" busy={busy} onClick={() => void go()} className="w-full">Sign in</Button>
          )}
        </section>
      </main>
    </div>
  )
}
