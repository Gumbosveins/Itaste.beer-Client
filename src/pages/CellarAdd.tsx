import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { CellarForm } from '../components/CellarForm'
import { PhotoBatch } from '../components/PhotoBatch'
import { RequireSignIn } from '../components/RequireSignIn'
import { WineResultList } from '../components/WineSearch'
import { Button, Spinner, TopBar } from '../components/ui'
import { ApiError, accountApi, type LabelReading } from '../lib/account'
import { errorMessage, wines } from '../lib/api'
import { emptyDetails, type CellarDetails } from '../lib/cellar'
import { shrinkPhoto } from '../lib/photo'
import type { WineSearchResult } from '../lib/types'
import { vintageLabel } from '../lib/wine'

interface Picked {
  wine: WineSearchResult
  vintageId: number
}

export default function CellarAdd() {
  return <RequireSignIn>{() => <AddWine />}</RequireSignIn>
}

function AddWine() {
  const navigate = useNavigate()
  const [picked, setPicked] = useState<Picked | null>(null)
  const [batch, setBatch] = useState<File[] | null>(null)
  const [saving, setSaving] = useState(false)

  const save = async (details: CellarDetails) => {
    if (!picked) {
      return
    }
    if (details.quantity < 1) {
      toast.error('Add at least one bottle')
      return
    }
    setSaving(true)
    try {
      const row = await accountApi.addToCellar(picked.wine.wineId, picked.vintageId, details)
      toast.success(`${row.wine.name} is in your cellar`)
      navigate('/cellar')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not add the wine')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="Add wine" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-20 pt-8 sm:px-6">
        {batch ? (
          <PhotoBatch files={batch} onDone={() => navigate('/cellar')} onCancel={() => setBatch(null)} />
        ) : picked ? (
          <>
            <PickedWine picked={picked} onChange={() => setPicked(null)} />
            <section className="panel p-6">
              <CellarForm initial={emptyDetails()} submitLabel="Add to my cellar" busy={saving} onSubmit={(d) => void save(d)} />
            </section>
          </>
        ) : (
          <FindWine onPick={(wine, vintageId) => setPicked({ wine, vintageId })} onBatch={setBatch} />
        )}
      </main>
    </div>
  )
}

function PickedWine({ picked, onChange }: { picked: Picked; onChange: () => void }) {
  const year = picked.wine.vintages.find((v) => v.id === picked.vintageId)?.year ?? ''
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-white p-4">
      <span className="flex h-28 w-20 shrink-0 items-center justify-center">
        {picked.wine.image ? <img src={picked.wine.image} alt="" className="bottle max-h-28 w-auto" /> : null}
      </span>
      <span className="min-w-0 flex-[1_1_200px]">
        <span className="block text-sm text-muted">{picked.wine.winery}</span>
        <span className="block font-serif text-3xl font-semibold leading-tight">{picked.wine.name} {vintageLabel(year)}</span>
      </span>
      <Button variant="ghost" className="rounded-full" onClick={onChange}>Change</Button>
    </div>
  )
}

/** Photo of the label, or a search by name */
interface FindWineProps {
  onPick: (wine: WineSearchResult, vintageId: number) => void
  /** Several photos picked at once go to the batch screen */
  onBatch: (files: File[]) => void
}

function FindWine({ onPick, onBatch }: FindWineProps) {
  const photoInput = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState<'photo' | 'search' | null>(null)
  const [results, setResults] = useState<WineSearchResult[] | null>(null)
  const [label, setLabel] = useState<LabelReading | null>(null)
  const [preview, setPreview] = useState<string | null>(null)

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    e.target.value = ''
    const file = files[0]
    if (!file) {
      return
    }
    if (files.length > 1) {
      onBatch(files)
      return
    }
    setBusy('photo')
    setResults(null)
    setLabel(null)
    try {
      const photo = await shrinkPhoto(file)
      setPreview((old) => {
        if (old) {
          URL.revokeObjectURL(old)
        }
        return URL.createObjectURL(photo)
      })
      const scan = await accountApi.scan(photo)
      setLabel(scan.label)
      setResults(scan.results)
      if (scan.label) {
        setQuery(scan.label.query)
      } else {
        toast.error('Could not read a wine label in that photo. Try closer, or search by name.')
      }
    } catch (error: unknown) {
      const message = error instanceof ApiError || error instanceof Error ? error.message : 'Could not read the photo'
      toast.error(message)
    } finally {
      setBusy(null)
    }
  }

  const search = async (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q.length < 2) {
      toast.error('Type a wine, winery or region first')
      return
    }
    setBusy('search')
    setLabel(null)
    try {
      setResults(await wines.search(q))
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(null)
    }
  }

  return (
    <>
      <div>
        <h1 className="font-display text-5xl leading-none">Add a wine</h1>
        <p className="mt-3 text-muted">Photograph one bottle or a whole case, or search by name.</p>
      </div>

      <button
        type="button"
        onClick={() => photoInput.current?.click()}
        disabled={busy !== null}
        className="flex min-h-32 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-pink/40 bg-white p-6 text-center transition hover:border-pink disabled:opacity-70"
      >
        {busy === 'photo' ? (
          <>
            <Spinner className="h-8 w-8 text-pink" />
            <span className="font-semibold">Reading the label…</span>
          </>
        ) : (
          <>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" className="text-pink" aria-hidden>
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
            <span className="text-lg font-semibold">Photograph your bottles</span>
            <span className="text-sm text-muted">One or many at once, every label is read for you</span>
          </>
        )}
      </button>
      <input ref={photoInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void onPhoto(e)} />

      <form onSubmit={(e) => void search(e)} className="flex h-16 items-center gap-3 rounded-full border border-line bg-white pl-6 pr-2">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Search wines</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search wine, winery or region" className="w-full bg-transparent text-lg outline-none" />
        </label>
        <Button type="submit" busy={busy === 'search'} className="h-12 rounded-full px-6">Search</Button>
      </form>

      {label && (
        <div className="flex items-center gap-4 rounded-3xl bg-white p-4 text-sm">
          {preview && <img src={preview} alt="Your photo" className="h-20 w-16 rounded-xl object-cover" />}
          <div>
            <div className="text-muted">On the label</div>
            <div className="font-semibold">{[label.winery, label.wine, label.vintage].filter(Boolean).join(' · ')}</div>
            {(label.region || label.country) && <div className="text-muted">{[label.region, label.country].filter(Boolean).join(', ')}</div>}
          </div>
        </div>
      )}

      {results !== null && results.length === 0 && <p className="text-center text-muted">No wines found. Try the winery and the wine name.</p>}
      {results !== null && results.length > 0 && (
        <WineResultList results={results} actionLabel="Choose" preferredYear={label?.vintage ?? null} onPick={onPick} />
      )}
    </>
  )
}
