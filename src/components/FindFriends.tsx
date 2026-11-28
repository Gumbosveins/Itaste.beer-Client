import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { PersonAvatar } from './PersonAvatar'
import { Spinner } from './ui'
import { accountApi, refreshAccount } from '../lib/account'
import { MIN_SEARCH, personName, type PersonResult, type PersonStatus } from '../lib/friends'

const SEARCH_DELAY_MS = 300

/** Search people by name or email and send friend requests; onChange reloads the friends page */
export function FindFriends({ onChange }: { onChange: () => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PersonResult[] | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const q = query.trim()
    if (q.length < MIN_SEARCH) {
      setResults(null)
      return
    }
    let current = true
    const timer = window.setTimeout(() => {
      setBusy(true)
      accountApi
        .searchPeople(q)
        .then(
          (found) => current && setResults(found),
          () => current && setResults([]),
        )
        .finally(() => current && setBusy(false))
    }, SEARCH_DELAY_MS)
    return () => {
      current = false
      window.clearTimeout(timer)
    }
  }, [query])

  const setStatus = (id: string, status: PersonStatus) => setResults((r) => (r ?? []).map((p) => (p.id === id ? { ...p, status } : p)))

  const act = async (person: PersonResult) => {
    try {
      if (person.status === 'none') {
        const status = await accountApi.requestFriend(person.id)
        setStatus(person.id, status)
        toast.success(status === 'friend' ? `You and ${personName(person)} are friends` : `Friend request sent to ${personName(person)}`)
      } else if (person.status === 'incoming') {
        await accountApi.acceptFriend(person.id)
        setStatus(person.id, 'friend')
        toast.success(`You and ${personName(person)} are friends`)
      } else if (person.status === 'requested') {
        await accountApi.dropRequest(person.id)
        setStatus(person.id, 'none')
      }
      onChange()
      if (person.status === 'incoming') {
        void refreshAccount()
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not do that right now')
    }
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="find-title">
      <h2 id="find-title" className="font-display text-3xl">Find friends</h2>
      <label className="flex h-14 items-center gap-3 rounded-full border border-line bg-white px-5">
        <span className="sr-only">Search people</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or email" autoComplete="off" className="min-w-0 flex-1 bg-transparent text-lg outline-none" />
        {busy && <Spinner className="h-5 w-5 text-pink" />}
      </label>
      {results?.length === 0 && <p className="px-2 text-muted">Nobody found. Try their full email, or send them your invite link.</p>}
      {results && results.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-3xl bg-white">
          {results.map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-4 py-3">
              <PersonAvatar person={p} />
              <span className="min-w-0 flex-1 truncate font-semibold">{personName(p)}</span>
              <StatusButton status={p.status} onClick={() => void act(p)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function StatusButton({ status, onClick }: { status: PersonStatus; onClick: () => void }) {
  if (status === 'friend') {
    return <span className="rounded-full bg-up-soft px-3 py-1.5 text-xs font-semibold text-up">Friends</span>
  }
  const label: Record<Exclude<PersonStatus, 'friend'>, string> = { none: 'Add friend', incoming: 'Accept', requested: 'Requested · Cancel' }
  const style = status === 'requested' ? 'border border-line bg-white text-muted hover:border-muted' : 'bg-pink text-white hover:bg-pink-dark'
  return (
    <button type="button" onClick={onClick} className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition ${style}`}>
      {label[status]}
    </button>
  )
}
