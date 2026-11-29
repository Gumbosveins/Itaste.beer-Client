import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button, Field } from './ui'
import { accountApi, signedIn } from '../lib/account'
import { isWine } from '../lib/brand'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** For people without Google or Apple: we email a six digit code and a link, either one signs in */
export function EmailSignIn({ next, onDone }: { next: string; onDone: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const send = async (e: FormEvent) => {
    e.preventDefault()
    const address = email.trim()
    if (!EMAIL.test(address)) {
      toast.error('Check the email address')
      return
    }
    setBusy(true)
    try {
      await accountApi.emailStart(address, name.trim(), next, isWine)
      setSentTo(address)
      setCode('')
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Could not send the email')
    } finally {
      setBusy(false)
    }
  }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    if (!sentTo || code.length !== 6) {
      return
    }
    setBusy(true)
    try {
      signedIn(await accountApi.emailCode(sentTo, code))
      onDone()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Sign in failed')
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <form onSubmit={(e) => void verify(e)} className="flex flex-col gap-3">
        <p className="text-sm text-muted">
          We sent a code to <span className="font-semibold text-ink">{sentTo}</span>. Type it here, or tap the button in the email.
        </p>
        <Field
          label="Code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          className="font-mono text-2xl tracking-[0.5em]"
          autoFocus
          required
        />
        <Button type="submit" busy={busy} disabled={code.length !== 6}>Sign in</Button>
        <button type="button" onClick={() => setSentTo(null)} className="text-sm font-semibold text-pink hover:underline">
          Use another email or send a new code
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={(e) => void send(e)} className="flex flex-col gap-3">
      <Field label="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
      <Field label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" required />
      <Button type="submit" variant="dark" busy={busy} disabled={!email.trim()}>Email me a code</Button>
    </form>
  )
}
