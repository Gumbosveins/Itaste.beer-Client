import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { toast } from 'sonner'
import { BottleSize } from '../components/Ordering'
import { RequireSignIn } from '../components/RequireSignIn'
import { Spinner, TopBar } from '../components/ui'
import { accountApi, hasFeature, type Account } from '../lib/account'
import { basketEmail } from '../lib/cart'
import { caseLabel, formatMoney, mailtoLink, orderEmail, vintageText, type Order } from '../lib/offers'

export default function Orders() {
  return (
    <RequireSignIn>
      {(account) => (hasFeature(account, 'ordering') ? <OrdersPage account={account} /> : <Navigate to="/cellar" replace />)}
    </RequireSignIn>
  )
}

function OrdersPage({ account }: { account: Account }) {
  const [orders, setOrders] = useState<Order[] | null>(null)

  useEffect(() => {
    accountApi.orders().then(setOrders, () => setOrders([]))
  }, [])

  const cancel = async (order: Order) => {
    try {
      await accountApi.cancelOrder(order.id)
      setOrders((current) => (current ?? []).map((o) => (o.id === order.id ? { ...o, status: 'Cancelled' } : o)))
    } catch {
      toast.error('Could not cancel, try again')
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="My orders" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-20 pt-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-display text-5xl leading-none sm:text-6xl">My orders</h1>
          <Link to="/suppliers" className="inline-flex min-h-12 items-center rounded-full bg-cellar px-6 font-semibold text-foam transition hover:bg-black">Suppliers</Link>
        </div>
        {orders === null && <div className="flex justify-center py-16 text-pink"><Spinner className="h-8 w-8" /></div>}
        {orders?.length === 0 && (
          <section className="panel px-6 py-12 text-center">
            <h2 className="font-display text-3xl">No orders yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-muted">Press Order on any wine a supplier has, or browse a supplier list.</p>
          </section>
        )}
        <ul className="flex flex-col gap-3">
          {orders?.map((o) => {
            const cancelled = o.status === 'Cancelled'
            return (
              <li key={o.id} className={`flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-white p-4 ${cancelled ? 'opacity-60' : ''}`}>
                <span className="flex h-24 w-14 shrink-0 items-end justify-center">
                  {o.offer.image ? <img src={o.offer.image} alt="" className="bottle max-h-24 w-auto" /> : <BottleSize litres={o.offer.litres} className="h-20 text-cellar" />}
                </span>
                <span className="min-w-0 flex-[1_1_220px]">
                  <span className="block text-sm text-muted">{o.offer.supplier.name} · {new Date(o.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                  <span className="block font-serif text-2xl font-semibold leading-tight">{vintageText(o.offer.vintage)} {o.offer.winery ?? o.offer.listedName}</span>
                  <span className="block text-sm">{o.cases} × {o.offer.format} ({caseLabel(o.offer)}) · {formatMoney(o.total, o.currency)}</span>
                  {o.note && <span className="mt-1 block text-sm text-muted">{o.note}</span>}
                </span>
                <span className="flex flex-wrap items-center gap-2">
                  {cancelled ? (
                    <span className="rounded-full bg-soft px-3 py-1 text-xs font-semibold text-muted">Cancelled</span>
                  ) : (
                    <>
                      <a href={mailtoLink(emailFor(o, orders ?? [], account.name))} className="min-h-11 content-center rounded-full bg-pink px-4 text-sm font-semibold text-white transition hover:bg-pink-dark">Email</a>
                      <button type="button" onClick={() => void cancel(o)} className="min-h-11 rounded-full border border-line px-4 text-sm font-semibold transition hover:border-muted">Cancel</button>
                    </>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      </main>
    </div>
  )
}

/** A line ordered from the cart is emailed together with the rest of its basket */
function emailFor(order: Order, orders: readonly Order[], from: string | null): ReturnType<typeof orderEmail> {
  if (!order.basketId) {
    return orderEmail(order, from)
  }
  return basketEmail(orders.filter((o) => o.basketId === order.basketId && o.status !== 'Cancelled'), from)
}
