import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { stats } from '../lib/api'
import { hasTasterSession, readSession } from '../lib/session'
import { useMyList } from '../lib/myList'
import { CountBadge } from '../components/CountBadge'
import { firstName, hasFeature, useAuth, useFriendRequestCount } from '../lib/account'
import type { TopBeer } from '../lib/types'

const CELLAR_SIZE = 5
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v']

const ACTS = [
  { n: 'I', title: 'Build the flight', text: 'Search any wine, choose the vintage and order the glasses from crisp to bold. Score by nose, palate, finish and more.' },
  { n: 'II', title: 'Taste and score', text: 'Guests rate each glass on their phones while the big screen counts the votes. Want it blind? Hide the labels until the reveal.' },
  { n: 'III', title: 'The reveal', text: 'Uncover each bottle, its score and how your table compares with the Vivino crowd. Crown the wine of the night.' },
]

export default function WineHome() {
  const session = readSession()
  const canContinue = hasTasterSession(session)
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [cellar, setCellar] = useState<TopBeer[]>([])
  const myList = useMyList()
  const auth = useAuth()
  const requestCount = useFriendRequestCount()

  useEffect(() => {
    stats
      .topBeers('all', 'rating', 'wine')
      .then((result) => setCellar(result.beers.slice(0, CELLAR_SIZE)))
      .catch(() => setCellar([]))
  }, [])

  const join = (e: FormEvent) => {
    e.preventDefault()
    navigate(code.length === 4 ? `/join?code=${code}` : '/join')
  }

  return (
    <div className="min-h-screen bg-foam text-ink">
      <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-8">
        <Link to="/" className="text-[34px] leading-none text-ink" aria-label="iTaste.wine home">
          <span className="font-serif font-semibold">iTaste<span className="italic text-pink">.wine</span></span>
        </Link>
        <nav className="flex flex-wrap items-center gap-1 text-[15px] font-medium">
          <Link to="/howitworks" className="px-4 py-3 hover:text-pink">How it works</Link>
          <Link to="/cellar" className="px-4 py-3 hover:text-pink">My cellar</Link>
          {auth.status === 'signedIn' && hasFeature(auth.account, 'ordering') && <Link to="/suppliers" className="px-4 py-3 hover:text-pink">Suppliers</Link>}
          <Link to="/friends" className="px-4 py-3 hover:text-pink">Friends<CountBadge count={requestCount} label={`${requestCount} friend requests`} /></Link>
          <Link to="/list" className="px-4 py-3 hover:text-pink">My list{myList.length > 0 ? ` (${myList.length})` : ''}</Link>
          <Link to="/top" className="px-4 py-3 hover:text-pink">Top wines</Link>
          <Link to="/opendashboard" className="px-4 py-3 hover:text-pink">TV dashboard</Link>
          <a href="https://itaste.beer" className="px-4 py-3 hover:text-pink">Tasting beer?</a>
          {auth.status === 'signedIn' ? (
            <Link to="/account" className="px-4 py-3 hover:text-pink">{firstName(auth.account)}</Link>
          ) : (
            <Link to="/signin" className="px-4 py-3 hover:text-pink">Sign in</Link>
          )}
          <Link to="/create" className="rounded-full bg-ink px-5 py-3 font-semibold text-foam transition hover:bg-black">Host a tasting</Link>
        </nav>
      </header>

      <section className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-16 px-4 pb-24 pt-8 sm:px-8 sm:pt-12">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-7">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-pink">Wine tasting, scored live</div>
          <h1 className="font-serif text-[64px] font-medium leading-[0.92] sm:text-[104px]">
            Taste together.
            <br />
            <span className="italic text-pink">Crown</span> the best bottle.
          </h1>
          <p className="max-w-[500px] text-[19px] leading-relaxed text-ink/75">
            Pick the bottles from millions of wines and let every guest score on their phone. The big screen reveals how your table ranks each glass.
          </p>

          {canContinue && (
            <Link to={`/userRoom/${session.roomCode}`} className="flex max-w-[500px] items-center gap-3.5 rounded-3xl border border-line bg-white px-5 py-4 transition hover:border-muted">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pink font-bold text-white">{session.username?.charAt(0).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-muted">Pick up where you left off</span>
                <span className="block truncate text-[17px] font-bold">{session.username}</span>
              </span>
              <span className="rounded-xl bg-foam px-3 py-1 font-semibold tracking-[0.2em]">{session.roomCode}</span>
            </Link>
          )}

          <div className="flex flex-wrap items-stretch gap-3.5">
            <Link to="/create" className="inline-flex items-center gap-2.5 rounded-full bg-pink px-8 py-[18px] text-[17px] font-semibold text-white transition hover:bg-pink-dark">
              Host a tasting
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
            <form onSubmit={join} className="flex items-center gap-1.5 rounded-full border border-line bg-white py-1.5 pl-5 pr-1.5">
              <label htmlFor="wineCode" className="whitespace-nowrap text-sm text-muted">Got a code?</label>
              <input
                id="wineCode"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))}
                placeholder="ROOM"
                autoComplete="off"
                className="w-[92px] bg-transparent text-lg font-semibold tracking-[0.2em] outline-none"
              />
              <button type="submit" className="min-h-12 rounded-full bg-ink px-5 text-[15px] font-semibold text-foam transition hover:bg-black">Join</button>
            </form>
          </div>
          <p className="flex items-center gap-2.5 text-sm text-muted">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a8834a" strokeWidth="2" aria-hidden>
              <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" />
            </svg>
            Wine data, bottle shots and community ratings from Vivino
          </p>
        </div>

        <div className="flex min-w-0 flex-[1_1_420px] justify-center">
          <div className="relative flex h-[520px] w-full max-w-[500px] items-end justify-center gap-1 overflow-hidden rounded-t-[260px] rounded-b-[28px] border border-line bg-white px-8 pb-14 sm:h-[600px]">
            <img src="/wine/musar.png" alt="Château Musar Rouge" className="bottle h-[320px] w-auto -translate-y-1.5 sm:h-[380px]" />
            <img src="/wine/tignanello.png" alt="Antinori Tignanello" className="bottle h-[380px] w-auto sm:h-[450px]" />
            <img src="/wine/domp.png" alt="Dom Pérignon Brut" className="bottle h-[320px] w-auto -translate-y-1.5 sm:h-[380px]" />
            <div className="absolute inset-x-0 bottom-0 h-14 border-t border-line bg-[#efe6d8]" />
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-12 px-4 py-20 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-serif text-5xl font-medium leading-none sm:text-6xl">
              An evening in <span className="italic text-pink">three acts</span>
            </h2>
            <p className="max-w-[380px] leading-relaxed text-muted">No app to install. Guests join with a four letter code and the TV does the rest.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {ACTS.map((act) => (
              <div key={act.n} className="flex flex-col gap-3.5 rounded-3xl bg-foam p-8">
                <span className="font-serif text-[56px] italic leading-none text-[#a8834a]">{act.n}</span>
                <h3 className="text-xl font-bold">{act.title}</h3>
                <p className="leading-relaxed text-muted">{act.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {cellar.length > 0 && (
        <section className="mx-auto flex max-w-[1240px] flex-col gap-10 px-4 py-24 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.22em] text-pink">The iTaste cellar</div>
              <h2 className="mt-3 font-serif text-5xl font-medium leading-none sm:text-6xl">Top rated by our tasters</h2>
            </div>
            <Link to="/top" className="py-3 font-semibold text-pink hover:text-pink-dark">See the full chart</Link>
          </div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-5">
            {cellar.map((wine, i) => (
              <Link key={wine.id} to={`/wine/${wine.id}`} className="flex flex-col items-center gap-3.5 rounded-3xl border border-line bg-white px-5 pb-6 pt-6 text-center transition hover:-translate-y-0.5">
                <span className="self-start font-serif text-[26px] italic leading-none text-[#a8834a]">{ROMAN[i]}</span>
                {wine.label ? <img src={wine.label} alt="" className="bottle h-[200px] w-auto object-contain" loading="lazy" /> : <span className="h-[200px]" />}
                <span className="flex flex-col gap-1">
                  <span className="text-[13px] text-muted">{wine.brewery}</span>
                  <span className="font-serif text-2xl font-semibold leading-tight">{wine.name}</span>
                </span>
                <span className="flex items-baseline gap-1.5">
                  <span className="font-serif text-[40px] font-semibold leading-none text-pink">{wine.average.toFixed(1)}</span>
                  <span className="text-[13px] text-muted">{wine.tasters} tasters</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className={`px-4 pb-24 sm:px-8 ${cellar.length > 0 ? '' : 'pt-24'}`}>
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-8 rounded-[32px] bg-cellar p-8 text-foam sm:p-16">
          <div className="flex flex-[1_1_420px] flex-col gap-3.5">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-gold">Friday, eight o'clock</span>
            <h2 className="font-serif text-5xl font-medium leading-none sm:text-[56px]">
              Your table, your <span className="italic text-gold">sommelier night</span>.
            </h2>
          </div>
          <Link to="/create" className="rounded-full bg-foam px-9 py-5 text-[17px] font-bold text-cellar transition hover:bg-white">Create a room</Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-4 px-4 pb-12 text-sm text-muted sm:px-8">
        <span>
          iTaste.wine, sister of <a href="https://itaste.beer" className="underline">itaste.beer</a>. Please enjoy responsibly.
        </span>
        <span>
          Wine data courtesy of Vivino · <Link to="/privacy" className="underline">Privacy</Link> · <a className="underline" href="mailto:gumbosveins@gmail.com">gumbosveins@gmail.com</a>
        </span>
      </footer>
    </div>
  )
}
