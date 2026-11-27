import { Link } from 'react-router'
import { OrderButton } from '../components/Ordering'
import { TopBar } from '../components/ui'
import { useAuth } from '../lib/account'
import { isWine } from '../lib/brand'
import { isMystery, removeFromMyList, useMyList, vivinoUrl, type ListWine } from '../lib/myList'

function KnownWine({ wine }: { wine: ListWine }) {
  return (
    <>
      <span className="flex h-24 w-16 shrink-0 items-center justify-center">
        {wine.image ? <img src={wine.image} alt="" className="bottle max-h-24 w-auto" loading="lazy" /> : null}
      </span>
      <span className="min-w-0 flex-[1_1_200px]">
        <span className="block text-sm text-muted">{wine.maker}</span>
        <Link to={`/wine/${wine.id}`} className="block font-serif text-2xl font-semibold leading-tight hover:text-pink">{wine.name}</Link>
      </span>
    </>
  )
}

/** Saved during a blind tasting that is still going: no name, label or link yet */
function MysteryWine({ wine }: { wine: ListWine }) {
  return (
    <>
      <span className="flex h-24 w-16 shrink-0 items-center justify-center rounded-2xl bg-foam font-serif text-4xl italic text-muted" aria-hidden>?</span>
      <span className="min-w-0 flex-[1_1_200px]">
        <span className="block text-sm text-muted">Blind tasting {wine.blindRoom}</span>
        <span className="block font-serif text-2xl font-semibold leading-tight">Mystery wine</span>
        <span className="block text-sm text-muted">Revealed here when the tasting ends</span>
      </span>
    </>
  )
}

export default function MyList() {
  const list = useMyList()
  const signedIn = useAuth().status === 'signedIn'

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="My list" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-16 pt-8 sm:px-6">
        <div>
          <h1 className="font-display text-5xl leading-none sm:text-6xl">My list</h1>
          <p className="mt-3 text-muted">
            Wines you want to remember.{' '}
            {signedIn ? 'Saved to your account.' : !isWine ? 'Saved in this browser only.' : <>Saved in this browser only. <Link to="/signin?next=/list" className="font-semibold text-pink">Sign in</Link> to keep it everywhere.</>}
          </p>
        </div>

        {list.length === 0 ? (
          <section className="panel px-6 py-12 text-center">
            <h2 className="font-display text-3xl">Nothing here yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">Press Add to my list on a wine during a tasting, or on any wine page.</p>
            <Link to="/top" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-pink px-6 font-semibold text-white transition hover:bg-pink-dark">
              Browse top wines
            </Link>
          </section>
        ) : (
          <ul className="flex flex-col gap-3">
            {list.map((wine) => (
              <li key={`${wine.id}${wine.blindRoom ?? ''}`} className="flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-white p-4">
                {isMystery(wine) ? <MysteryWine wine={wine} /> : <KnownWine wine={wine} />}
                <span className="flex flex-wrap items-center gap-2">
                  {!isMystery(wine) && <OrderButton beverageId={wine.id} showPrice={false} />}
                  {!isMystery(wine) && (
                    <a href={vivinoUrl(wine)} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold transition hover:border-muted">
                      Vivino
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void removeFromMyList(wine)}
                    aria-label={`Remove ${isMystery(wine) ? 'mystery wine' : wine.name} from my list`}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition hover:bg-foam hover:text-ink"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
