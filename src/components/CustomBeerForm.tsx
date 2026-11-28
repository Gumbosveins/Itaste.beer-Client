import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button, Card, Field } from './ui'
import { editRoom, errorMessage } from '../lib/api'
import type { Beer } from '../lib/types'

interface CustomBeerFormProps {
  roomCode: string
  pin: number
  onCreated: (beer: Beer) => Promise<void> | void
}

const parseAbv = (text: string): number | null => {
  const value = Number.parseFloat(text.replace(',', '.'))
  return Number.isFinite(value) ? value : null
}

/** For beers Untappd does not have, like home brew or a brand new release. They get the default picture. */
export function CustomBeerForm({ roomCode, pin, onCreated }: CustomBeerFormProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [brewery, setBrewery] = useState('')
  const [style, setStyle] = useState('')
  const [abv, setAbv] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (name.trim().length < 2) {
      toast.error('Give the beer a name')
      return
    }
    setBusy(true)
    try {
      const beer = await editRoom.customBeer(roomCode, pin, { name: name.trim(), brewery: brewery.trim(), style: style.trim(), abv: parseAbv(abv) })
      await onCreated(beer)
      setName('')
      setBrewery('')
      setStyle('')
      setAbv('')
      setOpen(false)
    } catch (error) {
      toast.error(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="w-full rounded-[20px] border-2 border-dashed border-pink/40 bg-white/60 px-5 py-4 text-left transition hover:border-pink">
        <span className="block font-semibold">Not on Untappd? Add your own beer</span>
        <span className="block text-sm text-ink/60">Home brew, a new release or a mystery bottle. It gets a default picture.</span>
      </button>
    )
  }

  return (
    <Card>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <h2 className="font-semibold">Add your own beer</h2>
        <Field label="Beer name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required autoFocus />
        <Field label="Brewery" value={brewery} onChange={(e) => setBrewery(e.target.value)} maxLength={100} placeholder="Home brew" />
        <div className="grid grid-cols-[1fr_120px] gap-3">
          <Field label="Style" value={style} onChange={(e) => setStyle(e.target.value)} maxLength={60} placeholder="IPA, stout, lager" />
          <Field label="ABV %" value={abv} onChange={(e) => setAbv(e.target.value.replace(/[^\d.,]/g, '').slice(0, 5))} inputMode="decimal" placeholder="5.0" />
        </div>
        <div className="flex gap-3">
          <Button type="submit" busy={busy}>Add to the tasting</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        </div>
      </form>
    </Card>
  )
}
