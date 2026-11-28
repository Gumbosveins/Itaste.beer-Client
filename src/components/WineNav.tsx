import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { CountBadge } from './CountBadge'
import { PersonAvatar } from './PersonAvatar'
import { firstName, hasFeature, signOut, useAuth, useFriendRequestCount } from '../lib/account'
import { useMyList } from '../lib/myList'

interface NavItem {
  to: string
  label: string
  badge?: number
  external?: boolean
}

/** Links grouped for the menus: what is mine, tastings, and the rest */
function useNavGroups(): { mine: NavItem[]; tastings: NavItem[]; more: NavItem[] } {
  const auth = useAuth()
  const list = useMyList()
  const requests = useFriendRequestCount()
  const ordering = auth.status === 'signedIn' && hasFeature(auth.account, 'ordering')
  const mine: NavItem[] = [
    { to: '/cellar', label: 'My cellar' },
    { to: '/friends', label: 'Friends', badge: requests },
    { to: '/list', label: list.length > 0 ? `My list (${list.length})` : 'My list' },
    ...(ordering ? [{ to: '/suppliers', label: 'Suppliers' }, { to: '/orders', label: 'My orders' }] : []),
  ]
  const tastings: NavItem[] = [
    { to: '/create', label: 'Host a tasting' },
    { to: '/top', label: 'Top wines' },
    { to: '/opendashboard', label: 'TV dashboard' },
    { to: '/howitworks', label: 'How it works' },
  ]
  const more: NavItem[] = [{ to: 'https://itaste.beer', label: 'Tasting beer?', external: true }]
  return { mine, tastings, more }
}

/** The itaste.wine header: a few links on wide screens with the rest under the account, one menu on phones */
export function WineNav() {
  const requests = useFriendRequestCount()
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()

  useEffect(() => setMenu(false), [pathname])

  return (
    <header className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 py-5 sm:px-8 sm:py-6">
      <Link to="/" className="text-[30px] leading-none text-ink sm:text-[34px]" aria-label="iTaste.wine home">
        <span className="font-serif font-semibold">iTaste<span className="italic text-pink">.wine</span></span>
      </Link>

      <nav className="hidden items-center gap-1 text-[15px] font-medium lg:flex" aria-label="Main">
        <NavLink to="/cellar">My cellar</NavLink>
        <NavLink to="/friends">Friends<CountBadge count={requests} label={`${requests} friend requests`} /></NavLink>
        <NavLink to="/top">Top wines</NavLink>
        <NavLink to="/howitworks">How it works</NavLink>
      </nav>

      <div className="flex items-center gap-2">
        <Link to="/create" className="hidden rounded-full bg-ink px-5 py-3 text-[15px] font-semibold text-foam transition hover:bg-black sm:inline-flex">
          Host a tasting
        </Link>
        <div className="hidden lg:block">
          <AccountMenu />
        </div>
        <button
          type="button"
          onClick={() => setMenu(true)}
          aria-label="Open menu"
          aria-expanded={menu}
          className="relative flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white transition hover:border-muted lg:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          {requests > 0 && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-pink ring-2 ring-white" aria-hidden />}
        </button>
      </div>

      {menu && <MobileMenu onClose={() => setMenu(false)} />}
    </header>
  )
}

function NavLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="inline-flex items-center rounded-full px-4 py-3 transition hover:text-pink">
      {children}
    </Link>
  )
}

/** Avatar button on wide screens; opens everything that is mine plus the rarer links */
function AccountMenu() {
  const auth = useAuth()
  const { mine, tastings, more } = useNavGroups()
  const requests = useFriendRequestCount()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const account = auth.status === 'signedIn' ? auth.account : null
  // The header already shows My cellar, Friends, Top wines and How it works
  const shown = new Set(['/cellar', '/friends', '/top', '/howitworks', '/create'])
  const rare = [...mine, ...tastings, ...more].filter((item) => !shown.has(item.to))

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-4 text-[15px] font-semibold transition hover:border-muted"
      >
        {account ? (
          <span className="relative">
            <PersonAvatar person={account} small />
            {requests > 0 && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-pink ring-2 ring-white" aria-hidden />}
          </span>
        ) : (
          <span className="pl-3">Menu</span>
        )}
        {account && firstName(account)}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-64 overflow-hidden rounded-3xl border border-line bg-white py-2 shadow-[0_20px_50px_rgba(42,14,22,0.18)]">
          {rare.map((item) => (
            <MenuLink key={item.to} item={item} onPick={() => setOpen(false)} />
          ))}
          <div className="my-2 border-t border-line" />
          {account ? (
            <>
              <MenuLink item={{ to: '/account', label: 'Account' }} onPick={() => setOpen(false)} />
              <button type="button" role="menuitem" onClick={() => void signOut()} className="block w-full px-5 py-2.5 text-left text-[15px] text-muted transition hover:bg-foam hover:text-ink">
                Sign out
              </button>
            </>
          ) : (
            <MenuLink item={{ to: '/signin', label: 'Sign in' }} onPick={() => setOpen(false)} />
          )}
        </div>
      )}
    </div>
  )
}

function MenuLink({ item, onPick }: { item: NavItem; onPick: () => void }) {
  const cls = 'flex items-center px-5 py-2.5 text-[15px] font-medium transition hover:bg-foam hover:text-pink'
  return item.external ? (
    <a href={item.to} role="menuitem" className={cls}>{item.label}</a>
  ) : (
    <Link to={item.to} role="menuitem" onClick={onPick} className={cls}>
      {item.label}
      {item.badge ? <CountBadge count={item.badge} label={`${item.badge} new`} /> : null}
    </Link>
  )
}

/** Full screen menu on phones and tablets, grouped so it reads at a glance */
function MobileMenu({ onClose }: { onClose: () => void }) {
  const auth = useAuth()
  const { mine, tastings, more } = useNavGroups()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return (
    <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-foam px-4 pb-10 pt-5 sm:px-8">
      <div className="flex items-center justify-between">
        <span className="font-serif text-[30px] font-semibold leading-none">iTaste<span className="italic text-pink">.wine</span></span>
        <button type="button" onClick={onClose} aria-label="Close menu" className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      {auth.status === 'signedIn' ? (
        <Link to="/account" className="mt-6 flex items-center gap-3 rounded-3xl bg-white p-4">
          <PersonAvatar person={auth.account} />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{auth.account.name ?? 'Your account'}</span>
            <span className="text-sm text-muted">Account</span>
          </span>
        </Link>
      ) : (
        <Link to="/signin" className="mt-6 flex min-h-14 items-center justify-center rounded-full border border-line bg-white font-semibold">Sign in</Link>
      )}

      <Link to="/create" className="mt-4 flex min-h-14 items-center justify-center rounded-full bg-ink text-base font-semibold text-foam">Host a tasting</Link>

      <MenuGroup title="Your wine" items={mine} />
      <MenuGroup title="Tastings" items={tastings.slice(1)} />
      <MenuGroup title="More" items={more} />
    </div>
  )
}

function MenuGroup({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <section className="mt-7">
      <h2 className="px-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted">{title}</h2>
      <ul className="mt-2 divide-y divide-line rounded-3xl bg-white">
        {items.map((item) => (
          <li key={item.to}>
            {item.external ? (
              <a href={item.to} className="flex min-h-14 items-center px-5 text-lg font-medium">{item.label}</a>
            ) : (
              <Link to={item.to} className="flex min-h-14 items-center px-5 text-lg font-medium">
                {item.label}
                {item.badge ? <CountBadge count={item.badge} label={`${item.badge} new`} /> : null}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
