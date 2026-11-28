import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { accountApi } from '../lib/account'
import type { CellarFilter, CellarWine } from '../lib/cellar'
import { doneCount, firstOpenStep, guideSteps, type GuideStepId } from '../lib/cellarGuide'

interface CellarGuideProps {
  cellar: CellarWine[]
  onFilter: (filter: CellarFilter) => void
  onClose: () => void
}

interface StepCopy {
  /** Under the progress bar */
  short: string
  title: string
  text: string
  art: ReactNode
}

const COPY: Record<GuideStepId, StepCopy> = {
  add: {
    short: 'Add bottles',
    title: 'Photograph your bottles',
    text: 'Take a photo of one bottle or a whole case. Every label is read for you, matched to the right wine and vintage, and you set how many you have.',
    art: <ArtPhotos />,
  },
  window: {
    short: 'Drinking window',
    title: 'Note when to drink it',
    text: 'The seller said "drink after 2027"? Open the wine and set the years. Your cellar then tells you what is ready, what to wait for and what to drink soon.',
    art: <ArtWindow />,
  },
  drink: {
    short: 'Open one',
    title: 'Open a bottle',
    text: 'Press Drink one when you open a bottle. The count goes down and the bottle moves to Drunk bottles with the date, so you remember what you had.',
    art: <ArtDrink />,
  },
  share: {
    short: 'Tell friends',
    title: 'Tell friends what you thought',
    text: 'Loved it or not worth it? From Drunk bottles, press Tell friends, choose Must try or Skip it and add a line. Your friends see it right away.',
    art: <ArtShare />,
  },
  friends: {
    short: 'Find friends',
    title: 'Bring your friends',
    text: 'Find friends by name or email, or send your invite link. You see what they recommend and can add their best bottles to your list.',
    art: <ArtFriends />,
  },
}

/** Step by step guide on My cellar; each step ticks off when the person has done it for real */
export function CellarGuide({ cellar, onFilter, onClose }: CellarGuideProps) {
  const [shared, setShared] = useState<boolean | null>(null)
  const [friends, setFriends] = useState<number | null>(null)

  useEffect(() => {
    accountApi.feed().then((feed) => setShared(feed.some((s) => s.mine)), () => setShared(null))
    accountApi.friends().then((info) => setFriends(info.friends.length), () => setFriends(null))
  }, [])

  const steps = useMemo(() => guideSteps({ cellar, shared, friends }), [cellar, shared, friends])
  const [active, setActive] = useState<number | null>(null)
  const index = active ?? firstOpenStep(steps)
  const step = steps[index]
  const copy = COPY[step.id]
  const done = doneCount(steps)

  return (
    <section aria-labelledby="guide-title" className="overflow-hidden rounded-[28px] border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <div>
          <h2 id="guide-title" className="font-display text-2xl leading-none sm:text-3xl">How your cellar works</h2>
          <p className="mt-1 text-sm text-muted">{done === steps.length ? 'All done. Cheers!' : `${done} of ${steps.length} done`}</p>
        </div>
        <button type="button" onClick={onClose} className="min-h-11 px-2 text-sm font-semibold text-muted hover:text-ink">Hide</button>
      </div>

      <ol className="flex gap-1.5 px-5 pt-4 sm:px-6" aria-label="Steps">
        {steps.map((s, i) => (
          <li key={s.id} className="flex-1">
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-current={i === index ? 'step' : undefined}
              aria-label={`Step ${i + 1}: ${COPY[s.id].title}${s.done ? ', done' : ''}`}
              className="group flex w-full flex-col gap-2 py-1 text-left"
            >
              <span className={`h-1.5 rounded-full transition ${s.done ? 'bg-up' : i === index ? 'bg-pink' : 'bg-soft group-hover:bg-line'}`} />
              <span className={`hidden items-center gap-1 text-xs font-semibold sm:flex ${i === index ? 'text-ink' : 'text-muted'}`}>
                {s.done ? <Check /> : <span className="tabular-nums">{i + 1}.</span>}
                <span className="truncate">{COPY[s.id].short}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid items-center gap-6 px-5 pb-6 pt-5 sm:grid-cols-[1fr_minmax(0,300px)] sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-pink">
            Step {index + 1} of {steps.length}
            {step.done && <span className="inline-flex items-center gap-1 rounded-full bg-up-soft px-2 py-0.5 normal-case tracking-normal text-up"><Check /> Done</span>}
          </div>
          <h3 className="mt-2 font-serif text-3xl font-semibold leading-tight">{copy.title}</h3>
          <p className="mt-2 max-w-prose text-ink/80">{copy.text}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <StepAction id={step.id} cellar={cellar} onFilter={onFilter} />
            <div className="ml-auto flex gap-2">
              <button type="button" disabled={index === 0} onClick={() => setActive(index - 1)} aria-label="Previous step" className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:border-muted disabled:opacity-40">
                <Chevron left />
              </button>
              <button type="button" disabled={index === steps.length - 1} onClick={() => setActive(index + 1)} aria-label="Next step" className="flex h-11 w-11 items-center justify-center rounded-full border border-line transition hover:border-muted disabled:opacity-40">
                <Chevron />
              </button>
            </div>
          </div>
        </div>
        <div className="order-first sm:order-none" aria-hidden>
          {copy.art}
        </div>
      </div>
    </section>
  )
}

function StepAction({ id, cellar, onFilter }: { id: GuideStepId; cellar: CellarWine[]; onFilter: (f: CellarFilter) => void }) {
  const primary = 'inline-flex min-h-12 items-center rounded-full bg-pink px-6 font-semibold text-white transition hover:bg-pink-dark'
  const first = cellar.find((c) => c.quantity > 0) ?? cellar[0]
  switch (id) {
    case 'add':
      return <Link to="/cellar/add" className={primary}>Add wine</Link>
    case 'window':
      return first ? <Link to={`/cellar/${first.id}`} className={primary}>Set years on {first.wine.name}</Link> : <Hint>Add a wine first</Hint>
    case 'drink':
      return cellar.some((c) => c.quantity > 0) ? (
        <button type="button" onClick={() => onFilter('all')} className={primary}>Show my bottles</button>
      ) : (
        <Hint>Add a wine first</Hint>
      )
    case 'share':
      return <button type="button" onClick={() => onFilter('drunk')} className={primary}>Go to Drunk bottles</button>
    case 'friends':
      return <Link to="/friends" className={primary}>Find friends</Link>
  }
}

function Hint({ children }: { children: ReactNode }) {
  return <span className="text-sm text-muted">{children}</span>
}

function Check() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

function Chevron({ left = false }: { left?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  )
}

// Small drawings of the real screens, so each step shows where to press

function Stage({ children }: { children: ReactNode }) {
  return <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-3xl bg-gradient-to-br from-[#f3ece3] to-[#efe2e6] p-4">{children}</div>
}

function Bottle({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 120" className={className} aria-hidden>
      <path d="M16 4h8v26c0 6 10 12 10 24v58a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V54c0-12 10-18 10-24z" fill="currentColor" />
      <rect x="9" y="66" width="22" height="26" rx="2" fill="#f7f1e8" />
    </svg>
  )
}

function ArtPhotos() {
  return (
    <Stage>
      <div className="flex items-end gap-2">
        {['-rotate-6', 'rotate-0 -translate-y-2', 'rotate-6'].map((tilt) => (
          <div key={tilt} className={`flex h-28 w-20 items-end justify-center rounded-2xl bg-white p-2 shadow-md ${tilt}`}>
            <Bottle className="h-24 text-cellar" />
          </div>
        ))}
      </div>
      <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-foam">Reading 3 labels…</span>
    </Stage>
  )
}

function ArtWindow() {
  return (
    <Stage>
      <div className="w-full max-w-[240px] rounded-2xl bg-white p-4 shadow-md">
        <div className="text-xs text-muted">Drinking window</div>
        <div className="mt-2 flex gap-2">
          <span className="flex-1 rounded-xl border border-pink bg-pink/5 px-3 py-2 text-center font-semibold">2027</span>
          <span className="self-center text-muted">to</span>
          <span className="flex-1 rounded-xl border border-line px-3 py-2 text-center font-semibold">2035</span>
        </div>
        <span className="mt-3 inline-block rounded-full bg-soft px-2.5 py-0.5 text-xs font-semibold text-muted">Not ready yet · 2027 to 2035</span>
      </div>
    </Stage>
  )
}

function ArtDrink() {
  return (
    <Stage>
      <div className="flex w-full max-w-[260px] items-center gap-3 rounded-2xl bg-white p-3 shadow-md">
        <Bottle className="h-14 text-cellar" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-serif text-lg font-semibold leading-tight">Tignanello 2019</div>
          <div className="text-xs text-muted">3 bottles</div>
        </div>
        <span className="relative rounded-full border border-ink px-3 py-1.5 text-xs font-semibold">
          Drink one
          <span className="absolute -right-1 -top-1 h-3 w-3 animate-ping rounded-full bg-pink" />
        </span>
      </div>
      <span className="absolute bottom-3 right-4 rounded-full bg-up-soft px-3 py-1 text-xs font-semibold text-up">→ Drunk bottles</span>
    </Stage>
  )
}

function ArtShare() {
  return (
    <Stage>
      <div className="flex gap-2">
        <span className="flex w-24 flex-col items-center gap-1 rounded-2xl border-2 border-pink bg-white px-2 py-3 text-xs font-semibold shadow-md">
          <span className="text-2xl">👍</span>Must try
        </span>
        <span className="flex w-24 flex-col items-center gap-1 rounded-2xl border-2 border-line bg-white px-2 py-3 text-xs font-semibold text-muted shadow-md">
          <span className="text-2xl">👎</span>Skip it
        </span>
      </div>
    </Stage>
  )
}

function ArtFriends() {
  return (
    <Stage>
      <div className="w-full max-w-[250px] rounded-2xl bg-white p-3 shadow-md">
        {['Anna', 'Jón'].map((name, i) => (
          <div key={name} className={`flex items-center gap-2 py-1.5 ${i ? 'border-t border-line' : ''}`}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-pink font-serif text-sm text-white">{name[0]}</span>
            <span className="flex-1 text-sm font-semibold">{name}</span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${i ? 'bg-pink text-white' : 'bg-up-soft text-up'}`}>{i ? 'Add friend' : 'Friends'}</span>
          </div>
        ))}
      </div>
    </Stage>
  )
}
