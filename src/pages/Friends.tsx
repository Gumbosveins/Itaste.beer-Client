import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { RequireSignIn } from '../components/RequireSignIn'
import { FindFriends } from '../components/FindFriends'
import { PersonAvatar } from '../components/PersonAvatar'
import { Button, Spinner, TopBar } from '../components/ui'
import { accountApi, refreshAccount, type Account } from '../lib/account'
import { inviteLink, personName, sendInvite, timeAgo, type Friend, type FriendsInfo, type Person, type WineShare } from '../lib/friends'
import { toggleMyList, useMyList } from '../lib/myList'

export default function Friends() {
  return <RequireSignIn>{(account) => <FriendsPage account={account} />}</RequireSignIn>
}

export function FriendJoin() {
  return <RequireSignIn>{() => <JoinPage />}</RequireSignIn>
}

function FriendsPage({ account }: { account: Account }) {
  const [info, setInfo] = useState<FriendsInfo | null>(null)
  const [feed, setFeed] = useState<WineShare[] | null>(null)
  const [removing, setRemoving] = useState<Friend | null>(null)

  const load = useCallback(() => {
    accountApi.friends().then(setInfo, (e: unknown) => toast.error(e instanceof Error ? e.message : 'Could not load your friends'))
    accountApi.feed().then(setFeed, () => setFeed([]))
  }, [])
  useEffect(load, [load])

  const invite = async () => {
    if (!info) {
      return
    }
    const result = await sendInvite(info.inviteCode, account.name)
    if (result === 'copied') {
      toast.success('Invite link copied. Paste it to a friend.')
    }
  }

  const reset = async () => {
    try {
      const code = await accountApi.resetInvite()
      setInfo((i) => (i ? { ...i, inviteCode: code } : i))
      toast.success('New invite link. The old one no longer works.')
    } catch {
      toast.error('Could not make a new link')
    }
  }

  const unfriend = async (friend: Friend) => {
    try {
      await accountApi.unfriend(friend.id)
      setRemoving(null)
      load()
    } catch {
      toast.error('Could not remove the friend')
    }
  }

  const answer = async (person: Person, accept: boolean) => {
    try {
      if (accept) {
        await accountApi.acceptFriend(person.id)
        toast.success(`You and ${personName(person)} are friends`)
      } else {
        await accountApi.dropRequest(person.id)
      }
      load()
      void refreshAccount()
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not answer the request')
    }
  }

  const unshare = async (share: WineShare) => {
    try {
      await accountApi.unshare(share.id)
      setFeed((f) => (f ?? []).filter((s) => s.id !== share.id))
    } catch {
      toast.error('Could not delete it')
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Friends" />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pb-20 pt-8 sm:px-6">
        <h1 className="font-display text-5xl leading-none sm:text-6xl">Friends</h1>

        <section className="relative overflow-hidden rounded-[28px] bg-cellar px-6 py-7 text-foam">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-pink/40 blur-3xl" aria-hidden />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="max-w-md">
              <h2 className="font-display text-3xl leading-none">Drink better together</h2>
              <p className="mt-2 text-foam/80">Send your link to friends. When one of you opens something great, or something to avoid, the others hear about it.</p>
            </div>
            <Button onClick={() => void invite()} disabled={!info} className="h-12 rounded-full px-6">Invite friends</Button>
          </div>
          {info && (
            <p className="relative mt-4 break-all text-xs text-foam/60">
              {inviteLink(info.inviteCode)} ·{' '}
              <button type="button" onClick={() => void reset()} className="font-semibold text-foam/80 underline-offset-2 hover:underline">New link</button>
            </p>
          )}
        </section>

        {info && info.incoming.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="requests-title">
            <h2 id="requests-title" className="font-display text-3xl">Friend requests</h2>
            <ul className="flex flex-col divide-y divide-line rounded-3xl border-2 border-pink/30 bg-white">
              {info.incoming.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <PersonAvatar person={p} />
                  <span className="min-w-0 flex-[1_1_140px] font-semibold">{personName(p)}</span>
                  <span className="ml-auto flex gap-2">
                    <button type="button" onClick={() => void answer(p, true)} className="min-h-11 rounded-full bg-pink px-4 text-sm font-semibold text-white transition hover:bg-pink-dark">Accept</button>
                    <button type="button" onClick={() => void answer(p, false)} className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold transition hover:border-muted">Decline</button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <FindFriends onChange={load} />

        <section className="flex flex-col gap-3" aria-labelledby="feed-title">
          <h2 id="feed-title" className="font-display text-3xl">What friends are drinking</h2>
          {feed === null && <div className="flex justify-center py-10 text-pink"><Spinner className="h-7 w-7" /></div>}
          {feed?.length === 0 && (
            <p className="rounded-3xl bg-white px-5 py-6 text-muted">
              Nothing yet. Press Tell friends on a wine in your <Link to="/cellar" className="font-semibold text-pink">cellar</Link> to share it.
            </p>
          )}
          <ul className="flex flex-col gap-3">
            {feed?.map((s) => (
              <ShareCard key={s.id} share={s} onDelete={() => void unshare(s)} />
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3" aria-labelledby="friends-title">
          <h2 id="friends-title" className="font-display text-3xl">
            Your friends <span className="font-sans text-base text-muted">{info?.friends.length ?? ''}</span>
          </h2>
          {info?.friends.length === 0 && <p className="text-muted">No friends yet. Find them above, or send your invite link.</p>}
          <ul className="flex flex-col divide-y divide-line rounded-3xl bg-white">
            {info?.friends.map((f) => (
              <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                <PersonAvatar person={f} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{personName(f)}</span>
                  <span className="text-xs text-muted">Friends since {new Date(f.since).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}</span>
                </span>
                <button type="button" onClick={() => setRemoving(f)} className="min-h-11 px-2 text-sm font-semibold text-muted hover:text-ink">Remove</button>
              </li>
            ))}
          </ul>
        </section>
        {info && info.outgoing.length > 0 && (
          <p className="text-sm text-muted">Waiting for {info.outgoing.map((p) => personName(p)).join(', ')} to accept.</p>
        )}
      </main>
      {removing && (
        <ConfirmDialog title={`Remove ${personName(removing)}?`} confirmLabel="Remove" onConfirm={() => void unfriend(removing)} onCancel={() => setRemoving(null)}>
          You stop seeing each other's wines. You can become friends again with a new invite.
        </ConfirmDialog>
      )}
    </div>
  )
}

function ShareCard({ share, onDelete }: { share: WineShare; onDelete: () => void }) {
  const list = useMyList()
  const saved = list.some((w) => w.id === share.wine.id && !w.blindRoom)
  const save = async () => {
    const ok = await toggleMyList({ id: share.wine.id, name: share.wine.name, maker: share.wine.brewery.name, vintage: share.wine.wine?.vintage ?? null, image: share.wine.lableSM ?? null })
    if (!ok) {
      toast.error('Could not save to your list')
    }
  }
  return (
    <li className="rounded-3xl border border-line bg-white p-4">
      <div className="flex items-center gap-3 text-sm">
        <PersonAvatar person={share.from} small />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold">{share.mine ? 'You' : personName(share.from)}</span>
          <span className="text-muted"> · {timeAgo(share.createdAt)}</span>
        </span>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${share.recommend ? 'bg-up-soft text-up' : 'bg-down-soft text-down'}`}>
          {share.recommend ? '👍 Try this' : '👎 Skip it'}
        </span>
      </div>
      <Link to={`/wine/${share.wine.id}`} className="group mt-3 flex items-center gap-4">
        <span className="flex h-24 w-14 shrink-0 items-center justify-center">
          {share.wine.lableSM ? <img src={share.wine.lableSM} alt="" loading="lazy" className="bottle max-h-24 w-auto" /> : null}
        </span>
        <span className="min-w-0">
          <span className="block text-sm text-muted">{share.wine.brewery.name}</span>
          <span className="block font-serif text-2xl font-semibold leading-tight group-hover:text-pink">{share.wine.name}</span>
          {share.note && <span className="mt-1 block text-ink/80">“{share.note}”</span>}
        </span>
      </Link>
      <div className="mt-3 flex justify-end gap-2">
        {share.mine ? (
          <button type="button" onClick={onDelete} className="min-h-11 px-3 text-sm font-semibold text-muted hover:text-ink">Delete</button>
        ) : (
          share.recommend && (
            <button type="button" onClick={() => void save()} disabled={saved} className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold transition hover:border-muted disabled:opacity-60">
              {saved ? 'On my list' : 'Add to my list'}
            </button>
          )
        )}
      </div>
    </li>
  )
}

function JoinPage() {
  const { code = '' } = useParams()
  const navigate = useNavigate()
  const [inviter, setInviter] = useState<Person | null | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    accountApi.inviter(code).then(setInviter, (e: unknown) => {
      setInviter(null)
      setError(e instanceof Error ? e.message : 'That invite link does not work any more')
    })
  }, [code])

  const accept = async () => {
    setBusy(true)
    try {
      const friend = await accountApi.joinFriend(code)
      toast.success(`You and ${personName(friend)} are friends`)
      navigate('/friends', { replace: true })
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not accept the invite')
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Friends" />
      <main className="mx-auto flex max-w-md flex-col items-center gap-5 px-4 pb-20 pt-16 text-center">
        {inviter === undefined && <Spinner className="h-8 w-8 text-pink" />}
        {inviter === null && (
          <>
            <h1 className="font-display text-4xl leading-none">Invite not found</h1>
            <p className="text-muted">{error}</p>
            <Link to="/friends" className="font-semibold text-pink">Go to Friends</Link>
          </>
        )}
        {inviter && (
          <>
            <PersonAvatar person={inviter} />
            <h1 className="font-display text-5xl leading-none">{personName(inviter)} invited you</h1>
            <p className="text-muted">Become friends to see the wines {personName(inviter)} recommends, and tell them about yours.</p>
            <Button busy={busy} onClick={() => void accept()} className="h-14 w-full rounded-full text-base">Accept and become friends</Button>
          </>
        )}
      </main>
    </div>
  )
}
