import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { Button, Card, Field, FormPage } from '../components/ui'
import { firstName, useAuth } from '../lib/account'
import { api, errorMessage } from '../lib/api'
import { writeSession } from '../lib/session'

export default function JoinRoom() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [roomCode, setRoomCode] = useState(() => (params.get('code') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))
  const [pin, setPin] = useState('')
  const [typed, setTyped] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const auth = useAuth()
  // Signed in people join under their own name unless they choose another one
  const accountName = auth.status === 'signedIn' && auth.account.name ? firstName(auth.account) : null
  const username = typed ?? accountName ?? ''
  const askName = typed !== null || accountName === null

  const valid = roomCode.length === 4 && /^\d{4}$/.test(pin) && username.trim().length > 0

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!valid) {
      return
    }
    setBusy(true)
    try {
      const result = await api.joinRoom({ roomCode, pin: Number(pin), username: username.trim() })
      writeSession({ userId: result.userId, roomCode, pin, username: username.trim() })
      navigate(`/userRoom/${roomCode}`)
    } catch (error) {
      toast.error(errorMessage(error))
      setBusy(false)
    }
  }

  return (
    <FormPage title="Join Room">
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field
            label="Room code"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
            className="font-mono text-xl tracking-[0.4em] uppercase"
            autoCapitalize="characters"
            autoComplete="off"
            required
            autoFocus
          />
          <Field label="Room pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" required />
          {askName ? (
            <Field label="Your name" value={username} onChange={(e) => setTyped(e.target.value)} maxLength={50} autoComplete="nickname" required />
          ) : (
            <p className="flex items-center justify-between gap-3 rounded-xl bg-black/[0.04] px-4 py-3 text-sm">
              <span>
                Joining as <span className="font-semibold">{accountName}</span>
              </span>
              <button type="button" onClick={() => setTyped(accountName ?? '')} className="font-semibold text-pink hover:underline">
                Change
              </button>
            </p>
          )}
          <Button type="submit" className="w-full" busy={busy} disabled={!valid}>
            Join Room
          </Button>
        </form>
      </Card>
    </FormPage>
  )
}
