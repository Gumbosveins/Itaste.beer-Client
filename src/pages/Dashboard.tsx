import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { IconButton, Logo, Spinner, TopBar } from '../components/ui'
import { EditIcon, EyeIcon, EyeOffIcon, PowerIcon } from '../components/icons'
import { EditRoomPanel } from '../components/EditRoomPanel'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { JoinQr } from '../components/JoinQr'
import { BeerList, CurrentBeer, Leaderboard, ResultReveal, UserList, type RevealState } from '../components/DashboardPanels'
import { DonateButton } from '../components/DonateButton'
import { api, editRoom, errorMessage } from '../lib/api'
import { useBeerHub } from '../lib/hub'
import { clearSession } from '../lib/session'
import { counted, flashColor, playSound, soundForScore, type FlashColor } from '../lib/scoring'
import { brand, isWine } from '../lib/brand'
import type { BeverageReview, Dashboard as DashboardData, DashboardBeverage, DashboardUser, NewUserJoinedEvent } from '../lib/types'

const FLASH_MS = 2500
const BELL_GAP_MS = 400
const REVEAL_STEP_MS = 1000
const REVEAL_STEPS = 6
const FINISH_APPLY_MS = 7100

function emptyReview(beverage: DashboardBeverage, user: NewUserJoinedEvent): BeverageReview {
  return {
    id: Date.now() + Math.random(),
    username: user.username,
    userId: user.userId,
    beverageId: beverage.beverageId,
    totalScore: 0,
    parts: [],
    comment: '',
    includeInCalculations: false,
  }
}

function replaceBeverage(data: DashboardData, beverageId: number, update: (b: DashboardBeverage) => DashboardBeverage): DashboardData {
  return { ...data, beverages: data.beverages.map((b) => (b.beverageId === beverageId ? update(b) : b)) }
}

export default function Dashboard() {
  const { roomCode = '', pin = '' } = useParams()
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [hidden, setHidden] = useState(false)
  const [currentId, setCurrentId] = useState<number | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [flashes, setFlashes] = useState<Record<string, FlashColor>>({})
  const lastBellRef = useRef(0)
  const [reveal, setReveal] = useState<RevealState | null>(null)
  const currentRef = useRef<number | null>(null)
  currentRef.current = currentId
  const dataRef = useRef<DashboardData | null>(null)
  dataRef.current = data
  const timers = useRef<number[]>([])

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms))
  }, [])

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), [])

  const sortBeverages = (d: DashboardData): DashboardData => ({ ...d, beverages: [...d.beverages].sort((a, b) => a.displayOrder - b.displayOrder) })

  useEffect(() => {
    api
      .getDashboard(roomCode, Number(pin))
      .then((d) => {
        setData(sortBeverages(d))
        setHidden(d.isBlind)
        const unlocked = d.beverages.find((b) => !b.isLocked && !b.reviewFinished)
        setCurrentId(unlocked?.beverageId ?? null)
      })
      .catch((e: unknown) => {
        toast.error(errorMessage(e))
        navigate('/opendashboard')
      })
  }, [roomCode, pin, navigate])

  // Reload after edits; keeps the open beer and any running reveal on screen
  const reload = useCallback(async () => {
    try {
      const d = await api.getDashboard(roomCode, Number(pin))
      setData((prev) => ({ ...sortBeverages(d), blindRevealCode: d.blindRevealCode ?? prev?.blindRevealCode ?? null }))
      setCurrentId((id) => (id !== null && d.beverages.some((b) => b.beverageId === id) ? id : null))
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }, [roomCode, pin])

  const [editing, setEditing] = useState(false)
  const [pendingUser, setPendingUser] = useState<DashboardUser | null>(null)
  const [removingUser, setRemovingUser] = useState(false)

  useBeerHub(data ? roomCode : undefined, 'JoinRoom', {
    NewUserJoined: (user: NewUserJoinedEvent) => {
      setData((prev) =>
        prev && !prev.users.some((u) => u.id === user.userId)
          ? {
              ...prev,
              users: [...prev.users, { id: user.userId, username: user.username }],
              beverages: prev.beverages.map((b) => ({ ...b, reviews: [...b.reviews, emptyReview(b, user)] })),
            }
          : prev,
      )
      toast.success(`${user.username} joined`)
    },
    NewReview: (review: BeverageReview) => {
      const before = dataRef.current?.beverages.find((b) => b.beverageId === review.beverageId)?.reviews.find((r) => r.userId === review.userId)
      // A big room votes in a burst; one bell per short window keeps it from turning into noise
      if (review.beverageId === currentRef.current && !before?.includeInCalculations && Date.now() - lastBellRef.current > BELL_GAP_MS) {
        lastBellRef.current = Date.now()
        playSound('/sounds/bell.wav')
      }
      setData((prev) => {
        if (!prev) {
          return prev
        }
        return replaceBeverage(prev, review.beverageId, (b) => {
          const previous = b.reviews.find((r) => r.userId === review.userId)
          const next: BeverageReview = { ...previous, ...review, username: previous?.username ?? review.username, includeInCalculations: true }
          return {
            ...b,
            reviews: previous ? b.reviews.map((r) => (r.userId === review.userId ? next : r)) : [...b.reviews, next],
          }
        })
      })
      setFlashes((prev) => ({ ...prev, [review.userId]: flashColor(review.totalScore) }))
      later(FLASH_MS, () =>
        setFlashes((prev) => {
          const { [review.userId]: _removed, ...rest } = prev
          return rest
        }),
      )
    },
    RoomUpdated: () => {
      void reload()
    },
  }, () => {
    // Joins and reviews sent before this screen was in the group were missed, reload them
    void reload()
  })

  const showJoin = () => {
    setCurrentId(null)
    setReveal(null)
  }

  const openBeer = async (beer: DashboardBeverage) => {
    // Clicking the open beer again goes back to the tasters and the big join code; voting stays open
    if (beer.beverageId === currentId && !reveal) {
      showJoin()
      return
    }
    setBusyId(beer.beverageId)
    try {
      await api.unlockBeer(roomCode, beer.beverageId)
      setCurrentId(beer.beverageId)
      setReveal(null)
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  const finishReview = async (beer: DashboardBeverage) => {
    if (!data) {
      return
    }
    setBusyId(beer.beverageId)
    try {
      const result = await api.finishReview(roomCode, beer.beverageId)
      const others = data.beverages.filter((b) => b.reviewFinished && b.beverageId !== beer.beverageId).map((b) => b.results.totalScore)
      const rank = others.filter((score) => score > result.totalScore).length + 1
      const scored = counted(beer.reviews)
      const byScore = [...scored].sort((a, b) => b.totalScore - a.totalScore)
      setReveal({ beer, result, rank, highest: byScore[0] ?? null, lowest: byScore[byScore.length - 1] ?? null, step: 0 })
      for (let step = 1; step <= REVEAL_STEPS; step++) {
        later(step * REVEAL_STEP_MS, () => setReveal((prev) => (prev ? { ...prev, step } : prev)))
      }
      // Airhorns and boos suit a beer night; the wine site reveals in silence
      if (!isWine) {
        later(REVEAL_STEPS * REVEAL_STEP_MS + 500, () => playSound(soundForScore(result.totalScore)))
      }
      later(FINISH_APPLY_MS, () =>
        setData((prev) => (prev ? replaceBeverage(prev, beer.beverageId, (b) => ({ ...b, results: result, reviewFinished: true })) : prev)),
      )
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  const removeUser = async () => {
    if (!pendingUser) {
      return
    }
    setRemovingUser(true)
    try {
      const result = await editRoom.removeUser(roomCode, Number(pin), pendingUser.id)
      toast.success(result.message)
      setPendingUser(null)
      await reload()
    } catch (e) {
      toast.error(errorMessage(e))
    } finally {
      setRemovingUser(false)
    }
  }

  const toggleHidden = () => {
    if (!data) {
      return
    }
    if (!hidden) {
      setHidden(true)
      return
    }
    const code = window.prompt('Reveal code')
    if (code === null) {
      return
    }
    if (code === data.blindRevealCode) {
      setHidden(false)
    } else {
      toast.error('Wrong reveal code')
    }
  }

  const logout = () => {
    clearSession()
    navigate('/')
  }

  const current = useMemo(() => data?.beverages.find((b) => b.beverageId === currentId) ?? null, [data, currentId])
  const allReviews = useMemo(() => data?.beverages.flatMap((b) => b.reviews) ?? [], [data])

  const currentIndex = data && current ? data.beverages.indexOf(current) + 1 : 0

  return (
    <div className={`flex h-screen flex-col ${isWine ? 'bg-[#1a0a10]' : 'bg-[#0d1712]'}`}>
      <TopBar
        className={isWine ? 'border-b border-[#44222c] bg-[#1a0a10]' : undefined}
        title={data?.name}
        right={
          <>
            {data && (
              <span className="mr-2 hidden items-center gap-3 md:flex">
                <span className="text-sm text-white/85">Join at <b className="text-white">{brand.site}</b> with</span>
                <span className={`rounded-[10px] pl-4 pr-2 pt-0.5 font-display text-[34px] leading-tight tracking-[0.25em] ${isWine ? 'rounded-full bg-foam px-5 text-cellar' : 'bg-white text-pink'}`}>{data.code}</span>
                <button type="button" onClick={showJoin} aria-label="Show the join code big" title="Show the join code big" className="rounded-2xl transition hover:scale-105">
                  <JoinQr roomCode={data.code} pin={pin} logo={false} className="h-12 w-12" />
                </button>
              </span>
            )}
            <span className="hidden lg:block"><DonateButton /></span>
            {data?.isBlind && (
              <IconButton label={hidden ? `Reveal ${brand.items}` : `Hide ${brand.items}`} onClick={toggleHidden}>{hidden ? <EyeIcon /> : <EyeOffIcon />}</IconButton>
            )}
            {data && <IconButton label="Edit room" onClick={() => setEditing(true)}><EditIcon /></IconButton>}
            <IconButton label="Close dashboard" onClick={logout}><PowerIcon /></IconButton>
          </>
        }
      />
      {!data && (
        <div className="flex flex-1 flex-col items-center justify-center bg-pink">
          <Logo className="w-60" />
          <Spinner className="mt-6 h-10 w-10 text-white" />
        </div>
      )}
      {data && (
        <div className="tv grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto px-5 pb-5 pt-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)_minmax(0,340px)] lg:overflow-hidden">
          <BeerList data={data} hidden={hidden} currentId={currentId} busyId={reveal ? null : busyId} onOpen={(b) => void openBeer(b)} />
          <section className="panel min-h-0 overflow-y-auto">
            {reveal ? (
              <ResultReveal reveal={reveal} hidden={hidden} />
            ) : current ? (
              <CurrentBeer
                roomCode={data.code}
                beverage={current}
                index={currentIndex}
                total={data.beverages.length}
                hidden={hidden}
                busy={busyId === current.beverageId}
                reviewTypes={data.reviewTypes}
                allReviews={allReviews}
                flashes={flashes}
                onFinish={() => void finishReview(current)}
              />
            ) : (
              <UserList users={data.users} roomCode={data.code} pin={pin} onDelete={(id) => setPendingUser(data.users.find((u) => u.id === id) ?? null)} />
            )}
          </section>
          <Leaderboard data={data} hidden={hidden} />
        </div>
      )}
      {editing && data && (
        <EditRoomPanel data={data} pin={Number(pin)} hidden={hidden} currentId={currentId} onClose={() => setEditing(false)} onChanged={reload} />
      )}
      {pendingUser && (
        <ConfirmDialog title={`Remove ${pendingUser.username}?`} confirmLabel="Remove" busy={removingUser} onCancel={() => setPendingUser(null)} onConfirm={() => void removeUser()}>
          They are sent back to the front page and can join again with the room code.
        </ConfirmDialog>
      )}
    </div>
  )
}
