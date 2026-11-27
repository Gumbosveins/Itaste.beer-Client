import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { RequireSignIn } from '../components/RequireSignIn'
import { Button, Spinner, TopBar } from '../components/ui'
import { accountApi, hasFeature, type DishPairing } from '../lib/account'
import type { CellarWine } from '../lib/cellar'

const IDEAS = ['Rjúpa on Christmas Eve', 'Lambalæri', 'Hamborgarhryggur', 'Humarsúpa', 'Steak night', 'Pizza and friends']

/** Food pairing costs money per answer, so it only opens for accounts where it is switched on */
export default function Pairing() {
  return <RequireSignIn>{(account) => (hasFeature(account, 'pairing') ? <PairingPage /> : <Navigate to="/cellar" replace />)}</RequireSignIn>
}

function PairingPage() {
  const [params, setParams] = useSearchParams()
  const [dish, setDish] = useState(params.get('dish') ?? '')
  const [busy, setBusy] = useState(false)
  const [answer, setAnswer] = useState<{ dish: string; pairing: DishPairing } | null>(null)
  const [cellar, setCellar] = useState<CellarWine[]>([])

  useEffect(() => {
    accountApi.cellar().then(setCellar, () => setCellar([]))
  }, [])

  const ask = async (text: string) => {
    const trimmed = text.trim()
    if (trimmed.length < 2) {
      toast.error('Tell us what you are eating first')
      return
    }
    setDish(trimmed)
    setParams({ dish: trimmed }, { replace: true })
    setBusy(true)
    try {
      setAnswer({ dish: trimmed, pairing: await accountApi.pairDish(trimmed) })
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not find a pairing')
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void ask(dish)
  }

  const picks = (answer?.pairing.fromCellar ?? [])
    .map((p) => ({ ...p, wine: cellar.find((c) => c.id === p.cellarId) }))
    .filter((p): p is typeof p & { wine: CellarWine } => p.wine !== undefined)

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Food pairing" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-20 pt-8 sm:px-6">
        <div>
          <h1 className="font-display text-5xl leading-none">What are you eating?</h1>
          <p className="mt-3 text-muted">Get the right wine for the meal, starting with what is already in your cellar.</p>
        </div>

        <form onSubmit={submit} className="flex h-16 items-center gap-3 rounded-full border border-line bg-white pl-6 pr-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Dish</span>
            <input value={dish} maxLength={200} onChange={(e) => setDish(e.target.value)} placeholder="Rjúpa with brown sauce" className="w-full bg-transparent text-lg outline-none" />
          </label>
          <Button type="submit" busy={busy} className="h-12 rounded-full px-6">Pair</Button>
        </form>

        {!answer && !busy && (
          <div className="flex flex-wrap gap-2">
            {IDEAS.map((idea) => (
              <button key={idea} type="button" onClick={() => void ask(idea)} className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold transition hover:border-muted">
                {idea}
              </button>
            ))}
          </div>
        )}

        {busy && (
          <div className="flex flex-col items-center gap-3 py-12 text-pink">
            <Spinner className="h-8 w-8" />
            <span className="font-semibold text-ink">Asking the sommelier…</span>
          </div>
        )}

        {answer && !busy && (
          <>
            <p className="font-serif text-2xl leading-snug">{answer.pairing.summary}</p>

            <section className="flex flex-col gap-3">
              <h2 className="font-display text-3xl">From your cellar</h2>
              {picks.length === 0 ? (
                <p className="text-muted">
                  Nothing in your cellar is a great match this time.{' '}
                  {cellar.length === 0 && <Link to="/cellar/add" className="font-semibold text-pink">Add your wines</Link>}
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {picks.map((p) => (
                    <li key={p.cellarId}>
                      <Link to={`/cellar/${p.cellarId}`} className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4 transition hover:border-muted">
                        <span className="flex h-20 w-14 shrink-0 items-center justify-center">
                          {p.wine.wine.lableSM ? <img src={p.wine.wine.lableSM} alt="" className="bottle max-h-20 w-auto" /> : null}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm text-muted">{p.wine.wine.brewery.name} · {p.wine.quantity} {p.wine.quantity === 1 ? 'bottle' : 'bottles'}</span>
                          <span className="block font-serif text-2xl font-semibold leading-tight">{p.wine.wine.name}</span>
                          <span className="mt-1 block text-sm">{p.why}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="font-display text-3xl">Wines to look for</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {answer.pairing.styles.map((s) => (
                  <li key={s.style} className="rounded-3xl bg-white p-5">
                    <div className="font-semibold">{s.style}</div>
                    <div className="mt-1 text-sm text-muted">{s.why}</div>
                  </li>
                ))}
              </ul>
            </section>

            {answer.pairing.tip && (
              <p className="rounded-3xl bg-cellar px-6 py-5 text-foam">
                <span className="font-semibold">Tip: </span>
                {answer.pairing.tip}
              </p>
            )}
          </>
        )}
      </main>
    </div>
  )
}
