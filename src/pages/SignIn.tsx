import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button, Field, Spinner, TopBar } from '../components/ui'
import { accountApi, useAuth, type AuthConfig } from '../lib/account'
import { isWine } from '../lib/brand'
import { devSignIn, renderGoogleButton, signInWithApple } from '../lib/signIn'
import { EmailSignIn } from '../components/EmailSignIn'

/** Only same site paths, so a crafted link cannot send people elsewhere after sign in */
export function safeNext(next: string | null, fallback: string = isWine ? '/cellar' : '/'): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : fallback
}

const COPY = isWine
  ? {
      title: 'Your cellar, in your pocket',
      text: 'Keep track of the bottles you own, when each one is ready to drink, and the wines you want to buy.',
      keep: 'to keep your cellar',
    }
  : {
      title: 'Sign in',
      text: 'Sign in to join or host a tasting, under your own name. The same account works on iTaste.wine.',
      keep: 'for your account',
    }

export default function SignIn() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [config, setConfig] = useState<AuthConfig | null>(null)
  const [failed, setFailed] = useState(false)
  const [appleBusy, setAppleBusy] = useState(false)
  const googleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    accountApi.config().then(setConfig, () => setFailed(true))
  }, [])

  const googleId = config?.googleClientId
  useEffect(() => {
    if (!googleId || !googleRef.current) {
      return
    }
    renderGoogleButton(googleRef.current, googleId, () => navigate(next, { replace: true }), (message) => toast.error(message)).catch(
      (e: unknown) => toast.error(e instanceof Error ? e.message : 'Google sign in did not load'),
    )
  }, [googleId, navigate, next])

  if (auth.status === 'signedIn') {
    return <Navigate to={next} replace />
  }

  const apple = async () => {
    if (!config?.appleServicesId) {
      return
    }
    setAppleBusy(true)
    try {
      if (await signInWithApple(config.appleServicesId)) {
        navigate(next, { replace: true })
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Apple sign in failed')
    } finally {
      setAppleBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Sign in" />
      <main className="mx-auto flex max-w-md flex-col gap-8 px-4 pb-16 pt-10">
        <div>
          <h1 className="font-display text-5xl leading-none">{COPY.title}</h1>
          <p className="mt-4 text-muted">{COPY.text}</p>
        </div>

        <section className="panel flex flex-col gap-4 p-6">
          {!config && !failed && <div className="flex justify-center py-6 text-pink"><Spinner className="h-8 w-8" /></div>}
          {failed && <p className="text-center text-muted">Sign in is not available right now. Try again in a moment.</p>}
          {config && !config.googleClientId && !config.appleServicesId && !config.devLogin && !config.emailLogin && (
            <p className="text-center text-muted">Sign in opens very soon.</p>
          )}
          {config?.appleServicesId && (
            <button
              type="button"
              onClick={() => void apple()}
              disabled={appleBusy}
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-full bg-black px-6 font-semibold text-white transition hover:bg-black/85 disabled:opacity-60"
            >
              {appleBusy ? <Spinner /> : <AppleLogo />}
              Continue with Apple
            </button>
          )}
          {config?.googleClientId && <div ref={googleRef} className="flex min-h-12 w-full justify-center" />}
          {config?.emailLogin && (
            <div className={config.googleClientId || config.appleServicesId ? 'border-t border-line pt-4' : ''}>
              {(config.googleClientId || config.appleServicesId) && <p className="mb-3 text-center text-sm text-muted">No Google or Apple? Use your email.</p>}
              <EmailSignIn next={next} onDone={() => navigate(next, { replace: true })} />
            </div>
          )}
          {config?.devLogin && <DevSignIn onDone={() => navigate(next, { replace: true })} />}
        </section>

        <p className="text-center text-sm text-muted">
          We only use your name and email {COPY.keep}. You can delete your account and everything in it at any time.{' '}
          <Link to="/privacy" className="font-semibold text-pink">Privacy and terms</Link>
        </p>
      </main>
    </div>
  )
}

/** Local testing only; the API refuses it unless Auth__DevLogin is on */
function DevSignIn({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState('dev@localhost')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await devSignIn(email, 'Dev Taster')
      onDone()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Sign in failed')
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-3 border-t border-line pt-4">
      <Field label="Developer email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Button type="submit" variant="dark" busy={busy}>Developer sign in</Button>
    </form>
  )
}

function AppleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9c-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8 2.2-1.3 3.1-2.5c1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1-3.2-1 0-2.2.7-3 1.5-.6.7-1.2 1.9-1 3.1 1.1.1 2.3-.6 3-1.4z" />
    </svg>
  )
}
