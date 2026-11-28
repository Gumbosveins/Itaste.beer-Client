import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { DonateButton } from '../components/DonateButton'
import { BeerNav } from '../components/BeerNav'
import { stats } from '../lib/api'
import { hasTasterSession, readSession } from '../lib/session'
import type { TopBeer } from '../lib/types'

const ON_TAP = 6

/** itaste.beer front page, dressed as an Irish pub: wood, bottle green paint, brass and a chalkboard */
export default function Home() {
  const session = readSession()
  const canContinue = hasTasterSession(session)
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [onTap, setOnTap] = useState<TopBeer[] | null>(null)

  useEffect(() => {
    stats
      .topBeers('all', 'rating', 'beer')
      .then((result) => setOnTap(result.beers.slice(0, ON_TAP)))
      .catch(() => setOnTap([]))
  }, [])

  const join = (e: FormEvent) => {
    e.preventDefault()
    navigate(code.length === 4 ? `/join?code=${code}` : '/join')
  }

  return (
    <div className="min-h-screen bg-foam text-ink">
      <BeerNav />

      <section className="woodgrain relative overflow-hidden bg-pink text-foam">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.15fr_1fr]">
          <div className="rounded-[6px] border-[6px] border-double border-gold/80 px-6 py-8 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)] sm:px-10 sm:py-12">
            <div className="text-xs font-semibold uppercase tracking-[0.3em] text-gold">Est. 2014 · Reykjavík</div>
            <h1 className="mt-4 font-display text-[52px] leading-[0.95] sm:text-[80px]">
              <span className="gilt">Beer tasting,</span>
              <br />
              <span className="italic text-foam">scored live.</span>
            </h1>
            <p className="mt-5 max-w-[460px] text-lg leading-relaxed text-foam/85">
              Pull up a stool. Everyone scores each pour on their phone, and the board above the bar shows the winner the moment the last vote is in.
            </p>

            {canContinue && (
              <Link
                to={`/userRoom/${session.roomCode}`}
                className="mt-7 flex max-w-[460px] items-center gap-3.5 rounded-xl border border-gold/40 bg-black/20 px-4 py-3 transition hover:bg-black/30"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold font-bold text-ink">{session.username?.charAt(0).toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] text-foam/70">Pick up where you left off</span>
                  <span className="block truncate text-[17px] font-semibold">{session.username}</span>
                </span>
                <span className="font-pubsign text-2xl tracking-[0.15em] text-gold">{session.roomCode}</span>
              </Link>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/create"
                className="inline-flex h-14 items-center gap-2 rounded-full bg-gold px-7 text-lg font-bold text-ink shadow-[0_8px_24px_rgba(0,0,0,0.3)] transition hover:-translate-y-0.5 hover:bg-[#e3b956]"
              >
                Host a tasting
                <span aria-hidden>→</span>
              </Link>
              <form onSubmit={join} className="flex h-14 items-center gap-2 rounded-full border border-foam/40 bg-black/15 pl-5 pr-1.5">
                <label className="flex items-center gap-2">
                  <span className="text-sm text-foam/75">Got a code?</span>
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))}
                    placeholder="ROOM"
                    aria-label="Room code"
                    autoCapitalize="characters"
                    className="w-[92px] bg-transparent font-display text-xl tracking-[0.25em] text-foam outline-none placeholder:text-foam/35"
                  />
                </label>
                <button type="submit" className="h-11 rounded-full bg-foam px-5 font-semibold text-pink transition hover:bg-white">Join</button>
              </form>
            </div>
          </div>

          <Chalkboard beers={onTap} />
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-8 sm:py-20">
        <div className="max-w-xl">
          <div className="text-xs font-semibold uppercase tracking-[0.3em] text-amber">How a night goes</div>
          <h2 className="mt-3 font-display text-5xl leading-none sm:text-6xl">Three rounds and a winner</h2>
          <p className="mt-4 text-lg text-muted">No app to install. Guests join with a four letter code and the TV does the rest.</p>
        </div>
        <ol className="mt-12 grid gap-10 sm:grid-cols-3">
          <BeerMat number="1" title="First round" text="Pick the beers from the whole of Untappd and set the order, from light lager to the darkest stout." />
          <BeerMat number="2" title="Second round" text="Everyone scores each pour on their phone. Want it blind? Hide the labels until the end." />
          <BeerMat number="3" title="Last orders" text="The board reveals every score, who agreed and who did not, and crowns the pint of the night." />
        </ol>
      </section>

      <section className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-6 px-4 pb-16 sm:px-8">
        <a
          href="https://www.vinbudin.is/heim/vorur/stoek-vara.aspx/?productid=05541/"
          target="_blank"
          rel="noopener sponsored"
          aria-label="Budweiser Budvar at Vínbúðin"
          className="group flex w-full items-center gap-5 overflow-hidden rounded-2xl bg-white py-3 pl-5 pr-8 text-left shadow-[0_14px_36px_rgba(43,26,16,0.15)] ring-2 ring-gold/50 transition hover:-translate-y-0.5 sm:w-auto"
        >
          <img src="/images/budvar.png" alt="Budweiser Budvar bottle" className="h-32 w-12 shrink-0 object-cover mix-blend-multiply transition group-hover:-rotate-3 sm:h-36 sm:w-14" />
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#a8862f]">Original Czech Lager</span>
            <span className="mt-0.5 block font-serif text-2xl font-bold italic leading-tight text-[#d7262b] sm:text-[28px]">Budweiser Budvar</span>
            <span className="mt-1 block text-[13px] text-muted">Brewed in České Budějovice since 1895</span>
          </span>
        </a>
      </section>

      <footer className="woodgrain bg-cellar text-foam/80">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-4 py-10 sm:px-8">
          <div>
            <div className="font-pubsign text-3xl text-gold">iTaste.beer</div>
            <p className="mt-2 max-w-sm text-sm">Making beer tastings more fun since 2014. Please enjoy responsibly.</p>
          </div>
          <nav className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-semibold">
            <Link to="/opendashboard" className="hover:text-gold">TV dashboard</Link>
            <Link to="/howitworks" className="hover:text-gold">How it works</Link>
            <a href="https://itaste.wine" className="hover:text-gold">Tasting wine?</a>
            <Link to="/privacy" className="hover:text-gold">Privacy</Link>
            <a href="mailto:gumbosveins@gmail.com" className="hover:text-gold">Bugs or ideas</a>
            <DonateButton />
          </nav>
        </div>
      </footer>
    </div>
  )
}

/** The board behind the bar: the best rated beers, written in chalk */
function Chalkboard({ beers }: { beers: TopBeer[] | null }) {
  return (
    <div className="relative mx-auto w-full max-w-[460px] rotate-[0.6deg]">
      <div className="woodgrain rounded-[10px] bg-cellar p-3 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
        <div className="chalkboard rounded-[4px] px-6 pb-7 pt-6 text-[#f1ede4]">
          <div className="text-center font-chalk text-[34px] font-bold leading-none">On tap tonight</div>
          <div className="mx-auto mt-2 h-px w-2/3 bg-[#f1ede4]/30" />
          {beers === null && <p className="mt-6 text-center font-chalk text-2xl text-[#f1ede4]/60">Writing the board…</p>}
          {beers?.length === 0 && <p className="mt-6 text-center font-chalk text-2xl text-[#f1ede4]/60">The board is wiped clean</p>}
          <ol className="mt-4 flex flex-col gap-2.5">
            {beers?.map((b, i) => (
              <li key={b.id}>
                <Link to={`/beer/${b.id}`} className="flex items-baseline gap-3 font-chalk transition hover:text-gold">
                  <span className="w-5 shrink-0 text-xl text-[#f1ede4]/55">{i + 1}.</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[24px] leading-tight">{b.name}</span>
                    <span className="block truncate text-base text-[#f1ede4]/55">{b.brewery}</span>
                  </span>
                  <span className="shrink-0 text-[24px] text-gold">{b.average.toFixed(2)}</span>
                </Link>
              </li>
            ))}
          </ol>
          <Link to="/top" className="mt-5 block text-center font-chalk text-xl text-[#f1ede4]/70 underline-offset-4 hover:text-gold hover:underline">
            See the whole board
          </Link>
        </div>
      </div>
    </div>
  )
}

function BeerMat({ number, title, text }: { number: string; title: string; text: ReactNode }) {
  return (
    <li className="flex flex-col items-center text-center">
      <span className="relative flex h-40 w-40 items-center justify-center rounded-full bg-white shadow-[0_10px_30px_rgba(43,26,16,0.12)] ring-[10px] ring-inset ring-pink/90">
        <span className="absolute inset-[18px] rounded-full border-2 border-dashed border-gold/70" aria-hidden />
        <span className="font-pubsign text-6xl text-pink">{number}</span>
      </span>
      <h3 className="mt-6 font-display text-3xl">{title}</h3>
      <p className="mt-2 max-w-[280px] text-muted">{text}</p>
    </li>
  )
}
