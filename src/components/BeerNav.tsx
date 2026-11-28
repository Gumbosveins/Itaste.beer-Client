import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { PersonAvatar } from './PersonAvatar'
import { firstName, useAuth } from '../lib/account'
import { useMyList } from '../lib/myList'

/** itaste.beer header: the pub sign on dark wood, a few links, and one menu on phones */
export function BeerNav() {
  const auth = useAuth()
  const list = useMyList()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])

  const links = [
    { to: '/howitworks', label: 'How it works' },
    { to: '/top', label: 'Top beers' },
    { to: '/opendashboard', label: 'TV dashboard' },
    { to: '/list', label: list.length > 0 ? `My list (${list.length})` : 'My list' },
  ]

  return (
    <header className="woodgrain relative z-20 border-b-4 border-gold/70 bg-cellar text-foam">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <Link to="/" className="font-pubsign text-[30px] leading-none text-gold sm:text-[34px]" aria-label="iTaste.beer home">
          iTaste<span className="text-foam">.beer</span>
        </Link>
        <nav className="hidden items-center gap-1 text-[15px] font-semibold lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className="rounded-full px-4 py-2.5 transition hover:text-gold">{l.label}</Link>
          ))}
          <a href="https://itaste.wine" className="rounded-full px-4 py-2.5 italic text-foam/80 transition hover:text-gold">Tasting wine?</a>
          <AccountLink />
        </nav>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/50 lg:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} />
          </svg>
        </button>
      </div>
      {open && (
        <nav className="border-t border-gold/30 px-4 pb-4 lg:hidden" aria-label="Menu">
          <ul className="flex flex-col">
            {links.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="flex min-h-12 items-center border-b border-foam/10 text-lg font-semibold">{l.label}</Link>
              </li>
            ))}
            <li>
              <a href="https://itaste.wine" className="flex min-h-12 items-center border-b border-foam/10 text-lg font-semibold">Tasting wine?</a>
            </li>
          </ul>
          <div className="mt-4">
            {auth.status === 'signedIn' ? (
              <Link to="/account" className="flex items-center gap-3 rounded-2xl bg-black/20 p-3">
                <PersonAvatar person={auth.account} />
                <span className="font-semibold">{auth.account.name ?? firstName(auth.account)}</span>
              </Link>
            ) : (
              <Link to="/signin" className="flex min-h-12 items-center justify-center rounded-full bg-gold font-bold text-ink">Sign in</Link>
            )}
          </div>
        </nav>
      )}
    </header>
  )
}

function AccountLink() {
  const auth = useAuth()
  if (auth.status !== 'signedIn') {
    return <Link to="/signin" className="ml-2 rounded-full bg-gold px-5 py-2.5 font-bold text-ink transition hover:bg-[#e3b956]">Sign in</Link>
  }
  return (
    <Link to="/account" className="ml-2 flex items-center gap-2 rounded-full border border-gold/50 py-1 pl-1 pr-4 transition hover:border-gold">
      <PersonAvatar person={auth.account} small />
      {firstName(auth.account)}
    </Link>
  )
}
