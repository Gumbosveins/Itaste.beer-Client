import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Button, Spinner } from './ui'
import { accountApi } from '../lib/account'
import { bySupplier, cart, useCart } from '../lib/cart'
import {
  bottleScale,
  caseLabel,
  formatLitres,
  formatMoney,
  formatUnit,
  inBond,
  stockText,
  unitLabel,
  useOfferIndex,
  type Offer,
  vintageText,
} from '../lib/offers'

/** A Bordeaux bottle drawn to scale, so a Melchior towers over a magnum */
export function BottleSize({ litres, className = 'h-12' }: { litres: number | null; className?: string }) {
  const k = bottleScale(litres)
  const h = 48 * k
  const w = h * 0.3
  const cx = 12
  const bottom = 48
  const bodyTop = bottom - h * 0.62
  const shoulder = bottom - h * 0.74
  const neck = w * 0.32
  const top = bottom - h
  const left = cx - w / 2
  const right = cx + w / 2
  const d = [
    `M${left} ${bottom}`,
    `V${bodyTop}`,
    `C${left} ${shoulder} ${cx - neck / 2} ${shoulder} ${cx - neck / 2} ${shoulder - h * 0.04}`,
    `V${top + h * 0.02}`,
    `H${cx + neck / 2}`,
    `V${shoulder - h * 0.04}`,
    `C${cx + neck / 2} ${shoulder} ${right} ${shoulder} ${right} ${bodyTop}`,
    `V${bottom}`,
    'Z',
  ].join(' ')
  return (
    <svg viewBox="0 0 24 48" className={className} aria-hidden>
      <path d={d} fill="currentColor" />
      <rect x={left + w * 0.1} y={bottom - h * 0.42} width={w * 0.8} height={h * 0.2} rx={w * 0.05} fill="var(--color-foam)" opacity="0.8" />
    </svg>
  )
}

export function FormatBadge({ offer }: { offer: Pick<Offer, 'format' | 'litres'> }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-cellar px-3 py-1 text-xs font-semibold text-foam">
      <BottleSize litres={offer.litres} className="h-4 w-2" />
      {offer.format}
      <span className="font-normal text-foam/70">{formatLitres(offer.litres)}</span>
    </span>
  )
}

export function ScoreBadge({ score, source }: { score: string | null; source: string | null }) {
  if (!score) {
    return null
  }
  const initials = source ? source.split(' ').map((w) => w[0]).join('') : ''
  return (
    <span title={source ?? undefined} className="inline-flex items-center gap-1 rounded-full border border-gold/50 px-2.5 py-0.5 text-xs font-semibold text-gold">
      {initials && <span className="font-normal">{initials}</span>}
      {score}
    </span>
  )
}

interface OrderButtonProps {
  beverageId: number
  className?: string
  /** Shows "from £x" next to Order */
  showPrice?: boolean
}

/** "Order" wherever a bottle appears, for accounts with the ordering beta and wines a supplier has */
export function OrderButton({ beverageId, className = '', showPrice = true }: OrderButtonProps) {
  const index = useOfferIndex()
  const [open, setOpen] = useState(false)
  const entry = index.get(beverageId)
  if (!entry) {
    return null
  }
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen(true)
        }}
        className={`group inline-flex min-h-11 items-center gap-2 rounded-full bg-cellar pl-4 ${showPrice ? 'pr-1.5' : 'pr-5'} text-sm font-semibold text-foam shadow-[0_6px_18px_rgba(42,14,22,0.25)] transition hover:bg-black ${className}`}
      >
        <CrateIcon />
        Order
        {showPrice && (
          <span className="rounded-full bg-foam/15 px-2.5 py-1 text-xs font-medium text-foam/90 transition group-hover:bg-foam/25">
            from {formatMoney(entry.fromPerUnit, entry.currency)}
          </span>
        )}
      </button>
      {open && <OrderSheet by={{ beverageId }} onClose={() => setOpen(false)} />}
    </>
  )
}

function CrateIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
      <path d="M3 8l9-4 9 4v8l-9 4-9-4z" />
      <path d="M3 8l9 4 9-4M12 12v8" />
    </svg>
  )
}

interface OrderSheetProps {
  by: { beverageId: number } | { offer: Offer }
  onClose: () => void
  /** Runs after the lines go in the cart, e.g. to save the wine on my list too */
  onAdded?: (offer: Offer, cases: number) => void
  /** Says "my list and cart" on the button */
  listToo?: boolean
}

/** Pick a format, choose cases and save an order request; the person then emails the supplier */
export function OrderSheet({ by, onClose, onAdded, listToo = false }: OrderSheetProps) {
  const [offers, setOffers] = useState<Offer[] | null>('offer' in by ? [by.offer] : null)
  const [selected, setSelected] = useState<number | null>('offer' in by ? by.offer.id : null)
  const [cases, setCases] = useState(1)
  const [added, setAdded] = useState<{ offer: Offer; cases: number } | null>(null)
  const beverageId = 'beverageId' in by ? by.beverageId : null

  useEffect(() => {
    if (beverageId === null) {
      return
    }
    accountApi.offers({ beverageId }).then(
      (list) => {
        setOffers(list)
        setSelected(list[0]?.id ?? null)
      },
      () => setOffers([]),
    )
  }, [beverageId])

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

  const offer = offers?.find((o) => o.id === selected) ?? null

  const submit = () => {
    if (!offer) {
      return
    }
    cart.add(offer, cases)
    setAdded({ offer, cases })
    onAdded?.(offer, cases)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Order"
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-foam shadow-2xl sm:rounded-[28px]"
      >
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-ink transition hover:bg-white">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className="overflow-y-auto">
          {offers === null && <div className="flex justify-center py-20 text-pink"><Spinner className="h-8 w-8" /></div>}
          {offers?.length === 0 && <p className="px-6 py-16 text-center text-muted">This wine is no longer on a supplier list.</p>}
          {offer && !added && (
            <OrderForm
              offers={offers ?? []}
              offer={offer}
              cases={cases}
              onSelect={(id) => {
                setSelected(id)
                setCases(1)
              }}
              onCases={setCases}
              onSubmit={submit}
              listToo={listToo}
            />
          )}
          {added && <CartAdded offer={added.offer} cases={added.cases} onClose={onClose} />}
        </div>
      </div>
    </div>
  )
}

interface OrderFormProps {
  offers: Offer[]
  offer: Offer
  cases: number
  onSelect: (id: number) => void
  onCases: (cases: number) => void
  onSubmit: () => void
  listToo: boolean
}

function OrderForm({ offers, offer, cases, onSelect, onCases, onSubmit, listToo }: OrderFormProps) {
  const total = offer.price * cases
  return (
    <>
      <OfferHero offer={offer} />
      <div className="flex flex-col gap-5 px-6 pb-6 pt-5">
        {offers.length > 1 && (
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink/80">Format</legend>
            <div className="flex flex-col gap-2">
              {offers.map((o) => (
                <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border bg-white px-4 py-3 transition ${o.id === offer.id ? 'border-pink ring-2 ring-pink/20' : 'border-line hover:border-muted'}`}>
                  <input type="radio" name="offer" checked={o.id === offer.id} onChange={() => onSelect(o.id)} className="sr-only" />
                  <BottleSize litres={o.litres} className="h-9 w-4 shrink-0 text-cellar" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{vintageText(o.vintage)} · {o.format} · {caseLabel(o)}</span>
                    <span className="block text-xs text-muted">{[o.supplier.name, stockText(o)].filter(Boolean).join(' · ')}</span>
                  </span>
                  <span className="text-right font-semibold">{formatMoney(o.price, o.currency)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-ink/80">{offer.unitsPerCase > 1 ? 'Cases' : 'How many'}</div>
            <div className="mt-1 flex items-center gap-2">
              <Stepper label="One less" disabled={cases <= 1} onClick={() => onCases(cases - 1)}>−</Stepper>
              <span className="w-10 text-center font-serif text-3xl font-semibold" aria-live="polite">{cases}</span>
              <Stepper label="One more" disabled={cases >= offer.casesAvailable} onClick={() => onCases(cases + 1)}>+</Stepper>
            </div>
            <div className="mt-1 text-xs text-muted">{[stockText(offer), `${formatMoney(offer.price, offer.currency)} per ${unitLabel(offer)}`].filter(Boolean).join(' · ')}</div>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted">Total</div>
            <div className="font-display text-4xl leading-none">{formatMoney(total, offer.currency)}</div>
            <div className="mt-1 text-xs text-muted">{formatMoney(offer.pricePerUnit, offer.currency)} per {formatUnit(offer)}{inBond(offer) ? ' · in bond' : ''}</div>
          </div>
        </div>

        <Button onClick={onSubmit} className="h-14 rounded-full text-base">
          Add {cases} {offer.unitsPerCase > 1 ? (cases === 1 ? 'case' : 'cases') : cases === 1 ? formatUnit(offer) : `${formatUnit(offer)}s`} to {listToo ? 'my list and cart' : 'cart'}
        </Button>
        <p className="text-center text-xs text-muted">
          Nothing is charged. Fill the cart, then send {offer.supplier.name} one order for everything. {inBond(offer) ? 'Prices are in bond, before duty, VAT and shipping.' : `${offer.supplier.name} confirms stock and the final price.`}
        </p>
      </div>
    </>
  )
}

function OfferHero({ offer }: { offer: Offer }) {
  return (
    <div className="relative flex items-end gap-5 overflow-hidden bg-cellar px-6 pb-6 pt-10 text-foam">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-pink/40 blur-3xl" aria-hidden />
      <div className="relative flex h-36 w-20 shrink-0 items-end justify-center rounded-2xl bg-foam/95 p-2">
        {offer.image ? <img src={offer.image} alt="" className="bottle max-h-32 w-auto" /> : <BottleSize litres={offer.litres} className="h-28 text-cellar" />}
      </div>
      <div className="relative min-w-0 flex-1">
        <div className="text-sm text-foam/70">{offer.winery ?? offer.listedName}</div>
        <div className="font-display text-6xl leading-none">{vintageText(offer.vintage)}</div>
        <div className="mt-1 truncate font-serif text-xl">{offer.wine ?? offer.listedName}</div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-foam/15 px-3 py-1 text-xs font-semibold">{offer.format} · {caseLabel(offer)}{offer.caseType ? ` · ${offer.caseType}` : ''}</span>
          {offer.score && <span className="rounded-full bg-gold/25 px-3 py-1 text-xs font-semibold text-[#f3dca9]">{offer.supplier.scoreSource ? 'RP ' : ''}{offer.score}</span>}
        </div>
      </div>
    </div>
  )
}

function CartAdded({ offer, cases, onClose }: { offer: Offer; cases: number; onClose: () => void }) {
  const lines = useCart()
  const supplierCart = bySupplier(lines).find((c) => c.supplier.slug === offer.supplier.slug)
  return (
    <div className="flex flex-col items-center gap-4 px-6 pb-8 pt-14 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-up-soft text-up" aria-hidden>
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
      <h2 className="font-display text-4xl leading-none">In your cart</h2>
      <p className="max-w-sm text-muted">
        {cases} × {vintageText(offer.vintage)} {offer.winery ?? offer.listedName} {offer.format.toLowerCase()}.
        {supplierCart && ` ${supplierCart.lines.length} ${supplierCart.lines.length === 1 ? 'wine' : 'wines'} from ${offer.supplier.name}, ${formatMoney(supplierCart.total, supplierCart.currency)}.`}
      </p>
      <Link to="/cart" onClick={onClose} className="inline-flex min-h-14 items-center gap-2 rounded-full bg-pink px-8 text-base font-semibold text-white transition hover:bg-pink-dark">
        Go to cart
      </Link>
      <button type="button" onClick={onClose} className="min-h-11 text-sm font-semibold text-muted hover:text-ink">Keep browsing</button>
    </div>
  )
}

function Stepper({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-xl font-semibold transition hover:border-muted disabled:opacity-40">
      {children}
    </button>
  )
}
