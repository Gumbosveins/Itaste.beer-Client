import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { toast } from 'sonner'
import { BottleSize } from '../components/Ordering'
import { RequireSignIn } from '../components/RequireSignIn'
import { Button, TopBar } from '../components/ui'
import { accountApi, hasFeature, type Account } from '../lib/account'
import { basketEmail, bySupplier, cart, useCart, type CartLine, type SupplierCart } from '../lib/cart'
import { caseLabel, formatMoney, inBond, mailtoLink, unitLabel, vintageText, type Order } from '../lib/offers'

export default function Cart() {
  return (
    <RequireSignIn>
      {(account) => (hasFeature(account, 'ordering') ? <CartPage account={account} /> : <Navigate to="/cellar" replace />)}
    </RequireSignIn>
  )
}

function CartPage({ account }: { account: Account }) {
  const lines = useCart()
  const carts = bySupplier(lines)
  const [sent, setSent] = useState<Order[][]>([])

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Cart" />
      <main className="mx-auto flex max-w-3xl flex-col gap-8 px-4 pb-20 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-5xl leading-none sm:text-6xl">Cart</h1>
          <Link to="/orders" className="font-semibold text-pink hover:text-pink-dark">My orders</Link>
        </div>

        {sent.map((orders) => (
          <SentBasket key={orders[0]?.basketId ?? orders[0]?.id} orders={orders} from={account.name} />
        ))}

        {carts.length === 0 && sent.length === 0 && (
          <section className="panel px-6 py-14 text-center">
            <h2 className="font-display text-3xl">Your cart is empty</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">Press Order on any wine a supplier has, then send them one order for everything.</p>
            <Link to="/suppliers" className="mt-6 inline-flex min-h-12 items-center rounded-full bg-cellar px-6 font-semibold text-foam transition hover:bg-black">
              Browse suppliers
            </Link>
          </section>
        )}

        {carts.map((c) => (
          <SupplierBasket key={c.supplier.slug} cart={c} onSent={(orders) => setSent((s) => [orders, ...s])} />
        ))}
      </main>
    </div>
  )
}

function SupplierBasket({ cart: c, onSent }: { cart: SupplierCart; onSent: (orders: Order[]) => void }) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const first = c.lines[0]?.offer
  const count = c.lines.reduce((n, l) => n + l.cases, 0)

  const send = async () => {
    setBusy(true)
    try {
      const orders = await accountApi.orderBasket(
        c.lines.map((l) => ({ offerId: l.offer.id, cases: l.cases })),
        note.trim() || null,
      )
      cart.remove(c.lines.map((l) => l.offer.id))
      onSent(orders)
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not send the order')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="overflow-hidden rounded-[28px] border border-line bg-white" aria-label={c.supplier.name}>
      <header className="flex flex-wrap items-baseline justify-between gap-2 bg-cellar px-5 py-4 text-foam">
        <h2 className="font-display text-3xl leading-none">{c.supplier.name}</h2>
        <span className="text-sm text-foam/70">{c.supplier.city}</span>
      </header>
      <ul className="divide-y divide-line">
        {c.lines.map((line) => (
          <CartRow key={line.offer.id} line={line} />
        ))}
      </ul>
      <div className="flex flex-col gap-4 border-t border-line bg-foam/60 p-5">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-ink/80">Note to {c.supplier.name}</span>
          <textarea
            value={note}
            maxLength={1000}
            rows={2}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Delivery to Reykjavík, any questions"
            className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-base outline-none transition focus:border-pink focus:ring-4 focus:ring-pink/15"
          />
        </label>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-sm text-muted">Total, {count} {count === 1 ? 'item' : 'items'}</div>
            <div className="font-display text-4xl leading-none">{formatMoney(c.total, c.currency)}</div>
            {first && <div className="mt-1 text-xs text-muted">{inBond(first) ? 'In bond, before duty, VAT and shipping' : `${c.supplier.name} confirms stock and the final price`}</div>}
          </div>
          <Button busy={busy} onClick={() => void send()} className="h-14 rounded-full px-8 text-base">
            Order from {c.supplier.name}
          </Button>
        </div>
      </div>
    </section>
  )
}

function CartRow({ line }: { line: CartLine }) {
  const o = line.offer
  const step = 'flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-lg font-semibold transition hover:border-muted disabled:opacity-40'
  return (
    <li className="flex flex-wrap items-center gap-4 p-4">
      <span className="flex h-20 w-12 shrink-0 items-end justify-center">
        {o.image ? <img src={o.image} alt="" className="bottle max-h-20 w-auto" /> : <BottleSize litres={o.litres} className="h-16 text-cellar" />}
      </span>
      <span className="min-w-0 flex-[1_1_180px]">
        <span className="block text-sm text-muted">{vintageText(o.vintage)} · {o.format} · {caseLabel(o)}</span>
        <span className="block font-serif text-xl font-semibold leading-tight">{o.winery ?? o.listedName}</span>
        {o.wine && <span className="block text-sm text-muted">{o.wine}</span>}
        <span className="block text-xs text-muted">{formatMoney(o.price, o.currency)} per {unitLabel(o)}</span>
      </span>
      <span className="flex items-center gap-1.5">
        <button type="button" className={step} aria-label="One less" disabled={line.cases <= 1} onClick={() => cart.setCases(o.id, line.cases - 1)}>−</button>
        <span className="w-8 text-center font-serif text-2xl font-semibold" aria-live="polite">{line.cases}</span>
        <button type="button" className={step} aria-label="One more" disabled={line.cases >= o.casesAvailable} onClick={() => cart.setCases(o.id, line.cases + 1)}>+</button>
      </span>
      <span className="ml-auto flex items-center gap-2">
        <span className="min-w-24 text-right font-semibold">{formatMoney(o.price * line.cases, o.currency)}</span>
        <button type="button" onClick={() => cart.remove([o.id])} aria-label={`Remove ${o.listedName}`} className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition hover:bg-foam hover:text-ink">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </span>
    </li>
  )
}

function SentBasket({ orders, from }: { orders: Order[]; from: string | null }) {
  const mail = basketEmail(orders, from)
  const supplier = orders[0]?.offer.supplier.name ?? 'the supplier'
  return (
    <section className="flex flex-col items-center gap-4 rounded-[28px] bg-cellar px-6 py-10 text-center text-foam">
      <h2 className="font-display text-4xl leading-none">Order saved</h2>
      <p className="max-w-sm text-foam/80">
        {orders.length} {orders.length === 1 ? 'wine' : 'wines'} for {supplier}. Send it in one email so they can confirm stock and delivery.
      </p>
      {mail.to && (
        <a href={mailtoLink(mail)} className="inline-flex min-h-14 items-center rounded-full bg-pink px-8 text-base font-semibold text-white transition hover:bg-pink-dark">
          Email {supplier}
        </a>
      )}
    </section>
  )
}
