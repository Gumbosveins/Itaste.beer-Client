import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from './ui'
import { accountApi, type WinePairing } from '../lib/account'

/** "What to eat with it" for one wine in the cellar */
export function FoodIdeas({ cellarId }: { cellarId: number }) {
  const [ideas, setIdeas] = useState<WinePairing | null>(null)
  const [busy, setBusy] = useState(false)

  const ask = async () => {
    setBusy(true)
    try {
      setIdeas(await accountApi.pairWine(cellarId))
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not find food ideas')
    } finally {
      setBusy(false)
    }
  }

  if (!ideas) {
    return (
      <Button variant="ghost" busy={busy} className="self-start rounded-full" onClick={() => void ask()}>
        What to eat with it
      </Button>
    )
  }
  return (
    <section className="panel flex flex-col gap-3 p-6">
      <h2 className="font-display text-3xl">What to eat with it</h2>
      <ul className="flex flex-col gap-3">
        {ideas.dishes.map((d) => (
          <li key={d.dish}>
            <div className="font-semibold">{d.dish}</div>
            <div className="text-sm text-muted">{d.why}</div>
          </li>
        ))}
      </ul>
      {ideas.tip && <p className="border-t border-line pt-3 text-sm"><span className="font-semibold">Tip: </span>{ideas.tip}</p>}
    </section>
  )
}
