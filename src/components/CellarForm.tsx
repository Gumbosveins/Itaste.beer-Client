import { useState, type FormEvent, type ReactNode } from 'react'
import { Button, Field } from './ui'
import { parseYear, type CellarDetails } from '../lib/cellar'

interface CellarFormProps {
  initial: CellarDetails
  submitLabel: string
  busy?: boolean
  onSubmit: (details: CellarDetails) => void
  children?: ReactNode
}

interface Draft {
  quantity: number
  favorite: boolean
  drinkFrom: string
  drinkUntil: string
  purchasedOn: string
  price: string
  store: string
  note: string
}

const toDraft = (d: CellarDetails): Draft => ({
  quantity: d.quantity,
  favorite: d.favorite,
  drinkFrom: d.drinkFrom?.toString() ?? '',
  drinkUntil: d.drinkUntil?.toString() ?? '',
  purchasedOn: d.purchasedOn ?? '',
  price: d.pricePerBottle?.toString() ?? '',
  store: d.store ?? '',
  note: d.note ?? '',
})

/** Turns the form into details, or a message about what to fix */
export function readDraft(d: Draft): CellarDetails | string {
  const from = parseYear(d.drinkFrom)
  const until = parseYear(d.drinkUntil)
  if ((d.drinkFrom.trim() && from === null) || (d.drinkUntil.trim() && until === null)) {
    return 'Write drinking years as four digits, like 2027'
  }
  if (from !== null && until !== null && from > until) {
    return 'Drink from must come before drink until'
  }
  const priceText = d.price.replace(/[\s.]/g, '').replace(',', '.')
  const price = priceText ? Number(priceText) : null
  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    return 'Write the price as a number'
  }
  return {
    quantity: d.quantity,
    favorite: d.favorite,
    drinkFrom: from,
    drinkUntil: until,
    purchasedOn: d.purchasedOn || null,
    pricePerBottle: price,
    store: d.store.trim() || null,
    note: d.note.trim() || null,
  }
}

const MAX_BOTTLES = 9999

/** Bottles, drinking window and purchase details for one wine */
export function CellarForm({ initial, submitLabel, busy = false, onSubmit, children }: CellarFormProps) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial))
  const [error, setError] = useState<string | null>(null)
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const result = readDraft(draft)
    if (typeof result === 'string') {
      setError(result)
      return
    }
    setError(null)
    onSubmit(result)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-sm font-medium text-ink/80">Bottles</div>
          <div className="mt-1 flex items-center gap-2">
            <StepButton label="One bottle less" onClick={() => set('quantity', Math.max(0, draft.quantity - 1))}>−</StepButton>
            <input
              aria-label="Bottles"
              inputMode="numeric"
              value={draft.quantity}
              onChange={(e) => set('quantity', Math.min(MAX_BOTTLES, Math.max(0, Number(e.target.value.replace(/\D/g, '')) || 0)))}
              className="h-11 w-20 rounded-xl border border-black/10 bg-white text-center text-lg font-semibold outline-none focus:border-pink"
            />
            <StepButton label="One bottle more" onClick={() => set('quantity', Math.min(MAX_BOTTLES, draft.quantity + 1))}>+</StepButton>
            <StepButton label="A case of six more" onClick={() => set('quantity', Math.min(MAX_BOTTLES, draft.quantity + 6))}>+6</StepButton>
          </div>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-4 text-sm font-semibold">
          <input type="checkbox" checked={draft.favorite} onChange={(e) => set('favorite', e.target.checked)} className="h-4 w-4 accent-[var(--color-pink)]" />
          Favorite
        </label>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-ink/80">When to drink it</legend>
        <p className="text-xs text-muted">What the seller or the winery said, for example drink after 2027.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From" inputMode="numeric" placeholder="2027" maxLength={4} value={draft.drinkFrom} onChange={(e) => set('drinkFrom', e.target.value)} />
          <Field label="Until" inputMode="numeric" placeholder="2035" maxLength={4} value={draft.drinkUntil} onChange={(e) => set('drinkUntil', e.target.value)} />
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Bought on" type="date" value={draft.purchasedOn} onChange={(e) => set('purchasedOn', e.target.value)} />
        <Field label="Price per bottle (kr.)" inputMode="decimal" placeholder="4990" value={draft.price} onChange={(e) => set('price', e.target.value)} />
        <Field label="Bought at" placeholder="Vínbúðin, winery, importer" maxLength={80} value={draft.store} onChange={(e) => set('store', e.target.value)} className="sm:col-span-2" />
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-ink/80">Note</span>
        <textarea
          value={draft.note}
          maxLength={1000}
          rows={3}
          onChange={(e) => set('note', e.target.value)}
          placeholder="Bought for the Christmas ptarmigan"
          className="w-full rounded-xl border border-black/10 bg-white px-4 py-3 text-base outline-none transition focus:border-pink focus:ring-4 focus:ring-pink/15"
        />
      </label>

      {error && <p role="alert" className="text-sm font-semibold text-[#b92f2f]">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" busy={busy} className="h-12 rounded-full px-7">{submitLabel}</Button>
        {children}
      </div>
    </form>
  )
}

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-line bg-white px-3 text-lg font-semibold transition hover:border-muted">
      {children}
    </button>
  )
}
