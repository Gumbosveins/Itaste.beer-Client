import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { BottleSize, FormatBadge, OrderSheet, ScoreBadge } from '../components/Ordering'
import { RequireSignIn } from '../components/RequireSignIn'
import { Spinner, TopBar } from '../components/ui'
import { accountApi, hasFeature, type Account } from '../lib/account'
import {
  caseLabel,
  filterOffers,
  formatCounts,
  formatMoney,
  sortOffers,
  stockText,
  unitLabel,
  type Offer,
  type OfferSort,
  type Supplier,
  type SupplierSummary,
  vintageText,
} from '../lib/offers'

/** Only the ordering beta sees suppliers; everyone else lands on the cellar */
function Beta({ account, children }: { account: Account; children: ReactNode }) {
  return hasFeature(account, 'ordering') ? <>{children}</> : <Navigate to="/cellar" replace />
}

export function SupplierList() {
  return <RequireSignIn>{(account) => <Beta account={account}><SupplierListPage /></Beta>}</RequireSignIn>
}

export function SupplierDetail() {
  return <RequireSignIn>{(account) => <Beta account={account}><SupplierPage /></Beta>}</RequireSignIn>
}

function SupplierListPage() {
  const [suppliers, setSuppliers] = useState<SupplierSummary[] | null>(null)
  useEffect(() => {
    accountApi.suppliers().then(setSuppliers, () => setSuppliers([]))
  }, [])

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Suppliers" />
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-4 pb-20 pt-10 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex rounded-full bg-cellar px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-foam">Beta</span>
          <h1 className="mt-4 font-display text-6xl leading-[0.95] sm:text-7xl">Order straight from the importer</h1>
          <p className="mt-4 text-lg text-muted">Price lists from wine merchants and importers, matched to every wine on iTaste. Find a bottle, pick the format and send the order.</p>
        </div>
        {suppliers === null && <div className="flex justify-center py-16 text-pink"><Spinner className="h-8 w-8" /></div>}
        <ul className="grid gap-5 sm:grid-cols-2">
          {suppliers?.map((s) => (
            <li key={s.slug}>
              <Link to={`/suppliers/${s.slug}`} className="group relative flex h-full flex-col overflow-hidden rounded-[28px] bg-cellar p-7 text-foam transition hover:-translate-y-0.5 hover:shadow-[0_20px_50px_rgba(42,14,22,0.35)]">
                <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-pink/50 blur-3xl" aria-hidden />
                <div className="relative flex items-end gap-1.5 text-foam/25" aria-hidden>
                  {[0.75, 1.5, 3, 5, 6, 18].map((l) => (
                    <BottleSize key={l} litres={l} className="h-16 w-4" />
                  ))}
                </div>
                <div className="relative mt-6 text-sm text-foam/70">{[s.city, s.country].filter(Boolean).join(', ')}</div>
                <h2 className="relative font-display text-4xl leading-none">{s.name}</h2>
                <div className="relative mt-2 font-serif text-xl italic text-[#f3dca9]">{s.listName}</div>
                <div className="relative mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <span><span className="font-display text-2xl">{s.wines}</span> wines</span>
                  <span><span className="font-display text-2xl">{s.offers}</span> lots</span>
                  {s.fromPerBottle !== null && <span>from <span className="font-display text-2xl">{formatMoney(s.fromPerBottle, s.currency)}</span></span>}
                </div>
                <span className="relative mt-6 inline-flex items-center gap-2 self-start rounded-full bg-foam px-5 py-2.5 text-sm font-semibold text-cellar transition group-hover:bg-white">
                  Open the list
                  <span aria-hidden>→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link to="/orders" className="self-start font-semibold text-pink hover:text-pink-dark">My orders</Link>
      </main>
    </div>
  )
}

const SORTS: { id: OfferSort; label: string }[] = [
  { id: 'vintage', label: 'Newest' },
  { id: 'oldest', label: 'Oldest' },
  { id: 'score', label: 'Top scores' },
  { id: 'priceLow', label: 'Price, low first' },
  { id: 'priceHigh', label: 'Price, high first' },
]

function SupplierPage() {
  const { slug = '' } = useParams()
  const [supplier, setSupplier] = useState<Supplier | null | undefined>(undefined)
  const [format, setFormat] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<OfferSort>('vintage')
  const [ordering, setOrdering] = useState<Offer | null>(null)

  useEffect(() => {
    accountApi.supplier(slug).then(setSupplier, () => setSupplier(null))
  }, [slug])

  const offers = supplier?.offers ?? []
  const formats = useMemo(() => formatCounts(offers), [offers])
  const shown = useMemo(() => sortOffers(filterOffers(offers, format, query), sort), [offers, format, query, sort])
  const wines = useMemo(() => new Set(offers.map((o) => o.vivinoWineId)).size, [offers])

  if (supplier === null) {
    return <Navigate to="/suppliers" replace />
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Suppliers" className="bg-cellar" />
      {supplier === undefined ? (
        <div className="flex justify-center py-24 text-pink"><Spinner className="h-8 w-8" /></div>
      ) : (
        <>
          <header className="relative overflow-hidden bg-cellar text-foam">
            <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-pink/40 blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-gold/20 blur-3xl" aria-hidden />
            <div className="relative mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-8 px-4 pb-12 pt-10 sm:px-6">
              <div className="max-w-2xl">
                <Link to="/suppliers" className="text-sm font-semibold text-foam/70 hover:text-foam">All suppliers</Link>
                <div className="mt-4 text-sm uppercase tracking-[0.16em] text-foam/60">{[supplier.city, supplier.country].filter(Boolean).join(', ')}</div>
                <h1 className="mt-2 font-display text-6xl leading-[0.92] sm:text-8xl">{supplier.name}</h1>
                <div className="mt-3 font-serif text-2xl italic text-[#f3dca9]">{supplier.listName}{supplier.listDate ? `, ${new Date(supplier.listDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</div>
                {supplier.description && <p className="mt-4 text-foam/80">{supplier.description}</p>}
              </div>
              <dl className="grid grid-cols-3 gap-6 text-center">
                <Stat label="Wines" value={String(wines)} />
                <Stat label="Lots" value={String(offers.length)} />
                <Stat label="Formats" value={String(formats.length)} />
              </dl>
            </div>
            <div className="relative mx-auto flex max-w-6xl items-end gap-5 overflow-x-auto px-4 pb-6 sm:px-6" aria-hidden>
              {(formats.some((f) => f.format === 'Bottle') ? formats : [{ format: 'Bottle', litres: 0.75 }, ...formats]).map((f) => (
                <div key={f.format} className="flex shrink-0 flex-col items-center gap-2">
                  <BottleSize litres={f.litres} className={`h-28 w-14 ${f.format === 'Bottle' ? 'text-foam/10' : 'text-foam/25'}`} />
                  <span className="text-[11px] uppercase tracking-[0.12em] text-foam/50">{f.format}</span>
                </div>
              ))}
            </div>
          </header>

          <div className="sticky top-14 z-10 border-b border-line bg-foam/90 backdrop-blur sm:top-[72px]">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6">
              <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                <FormatChip active={format === null} onClick={() => setFormat(null)} label="All" count={offers.length} />
                {formats.map((f) => (
                  <FormatChip key={f.format} active={format === f.format} onClick={() => setFormat(f.format)} label={f.format} count={f.count} litres={f.litres} />
                ))}
              </div>
              <div className="flex items-center gap-2 sm:gap-3">
                <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-white px-4">
                  <span className="sr-only">Search the list</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-muted" aria-hidden>
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                  <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Wine, producer or vintage" className="min-w-0 flex-1 bg-transparent outline-none" />
                </label>
                <label className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm">
                  <span className="sr-only text-muted sm:not-sr-only">Sort</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value as OfferSort)} className="bg-transparent font-semibold outline-none">
                    {SORTS.filter((s) => s.id !== 'score' || supplier.scoreSource).map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>

          <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pb-20 pt-6 sm:px-6">
            <p className="text-sm text-muted">{shown.length} of {offers.length} lots</p>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((o) => (
                <OfferCard key={o.id} offer={o} onOrder={() => setOrdering(o)} />
              ))}
            </ul>
            {shown.length === 0 && <p className="py-12 text-center text-muted">Nothing matches. Try another format or search.</p>}
            {supplier.priceTerms && <p className="mt-6 max-w-3xl text-xs text-muted">{supplier.priceTerms}{supplier.scoreSource ? ` Scores from ${supplier.scoreSource}.` : ''}</p>}
          </main>
        </>
      )}
      {ordering && <OrderSheet by={{ offer: ordering }} onClose={() => setOrdering(null)} />}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.14em] text-foam/60">{label}</dt>
      <dd className="font-display text-5xl leading-none">{value}</dd>
    </div>
  )
}

function FormatChip({ active, onClick, label, count, litres }: { active: boolean; onClick: () => void; label: string; count: number; litres?: number | null }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition ${active ? 'border-cellar bg-cellar text-foam' : 'border-line bg-white hover:border-muted'}`}
    >
      {litres !== undefined && <BottleSize litres={litres} className="h-5 w-2.5" />}
      {label}
      <span className={active ? 'text-foam/60' : 'text-muted'}>{count}</span>
    </button>
  )
}

function OfferCard({ offer, onOrder }: { offer: Offer; onOrder: () => void }) {
  return (
    <li className="group flex flex-col overflow-hidden rounded-[26px] border border-line bg-white transition hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(42,14,22,0.12)]">
      <div className="relative flex h-44 items-end justify-between bg-gradient-to-b from-[#f3ece3] to-white px-5 pb-3 pt-5">
        <div className="z-[1]">
          <div className="font-display text-6xl leading-none text-cellar">{vintageText(offer.vintage)}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <FormatBadge offer={offer} />
          </div>
        </div>
        {offer.image ? (
          <img src={offer.image} alt="" loading="lazy" className="bottle absolute bottom-2 right-5 max-h-40 w-auto transition duration-300 group-hover:-translate-y-1" />
        ) : (
          <BottleSize litres={offer.litres} className="h-36 text-cellar" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div>
          <div className="text-sm text-muted">{offer.region}</div>
          <div className="font-serif text-2xl font-semibold leading-tight">{offer.winery ?? offer.listedName}</div>
          {offer.wine && offer.wine !== offer.region && <div className="text-sm text-muted">{offer.wine}</div>}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-full bg-foam px-2.5 py-1 font-semibold text-ink">{caseLabel(offer)}{offer.caseType ? ` · ${offer.caseType}` : ''}</span>
          {stockText(offer) && <span>{stockText(offer)}</span>}
          <ScoreBadge score={offer.score} source={offer.supplier.scoreSource} />
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
          <div>
            <div className="font-display text-3xl leading-none">{formatMoney(offer.price, offer.currency)}</div>
            <div className="mt-1 text-xs text-muted">per {unitLabel(offer)}{offer.unitsPerCase > 1 ? ` · ${formatMoney(offer.pricePerUnit, offer.currency)} each` : ''}</div>
          </div>
          <button type="button" onClick={onOrder} className="min-h-11 rounded-full bg-cellar px-5 text-sm font-semibold text-foam transition hover:bg-black">
            Order
          </button>
        </div>
      </div>
    </li>
  )
}
