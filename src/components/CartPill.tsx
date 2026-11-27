import { Link, useLocation } from 'react-router'
import { useFeature } from '../lib/account'
import { bySupplier, cartCount, useCart } from '../lib/cart'
import { formatMoney } from '../lib/offers'

/** Floating cart button on every page while something is in the cart (ordering beta only) */
export function CartPill() {
  const ordering = useFeature('ordering')
  const lines = useCart()
  const { pathname } = useLocation()
  if (!ordering || lines.length === 0 || pathname === '/cart') {
    return null
  }
  const carts = bySupplier(lines)
  const count = cartCount(lines)
  const total = carts.length === 1 ? formatMoney(carts[0].total, carts[0].currency) : `${carts.length} suppliers`
  return (
    <Link
      to="/cart"
      className="fixed bottom-5 left-5 z-40 inline-flex min-h-14 items-center gap-3 rounded-full bg-cellar pl-5 pr-2 font-semibold text-foam shadow-[0_14px_34px_rgba(42,14,22,0.35)] transition hover:bg-black"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 4h2l2.4 11h11L21 8H6.2" />
        <circle cx="9.5" cy="19.5" r="1.5" />
        <circle cx="17.5" cy="19.5" r="1.5" />
      </svg>
      Cart · {count}
      <span className="rounded-full bg-foam/15 px-3 py-1.5 text-sm">{total}</span>
    </Link>
  )
}
