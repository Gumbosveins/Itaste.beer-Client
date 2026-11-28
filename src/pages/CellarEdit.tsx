import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { CellarForm } from '../components/CellarForm'
import { FoodIdeas } from '../components/FoodIdeas'
import { OrderButton } from '../components/Ordering'
import { ShareButton } from '../components/ShareWine'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { RequireSignIn } from '../components/RequireSignIn'
import { Button, Spinner, TopBar } from '../components/ui'
import { accountApi, useFeature } from '../lib/account'
import type { CellarDetails, CellarWine } from '../lib/cellar'
import { wineLine } from '../lib/wine'

export default function CellarEdit() {
  return <RequireSignIn>{() => <EditWine />}</RequireSignIn>
}

function EditWine() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [item, setItem] = useState<CellarWine | null | undefined>(undefined)
  const [saving, setSaving] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const pairing = useFeature('pairing')

  useEffect(() => {
    accountApi.cellar().then(
      (cellar) => setItem(cellar.find((c) => String(c.id) === id) ?? null),
      () => setItem(null),
    )
  }, [id])

  const save = async (details: CellarDetails) => {
    if (!item) {
      return
    }
    setSaving(true)
    try {
      await accountApi.updateCellar(item.id, details)
      toast.success('Saved')
      navigate('/cellar')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!item) {
      return
    }
    try {
      await accountApi.removeFromCellar(item.id)
      toast.success(`${item.wine.name} is out of your cellar`)
      navigate('/cellar')
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Could not remove')
    }
  }

  return (
    <div className="min-h-screen bg-foam">
      <TopBar title="My cellar" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-20 pt-8 sm:px-6">
        {item === undefined && <div className="flex justify-center py-16 text-pink"><Spinner className="h-8 w-8" /></div>}
        {item === null && (
          <p className="py-16 text-center text-muted">
            That wine is not in your cellar. <Link to="/cellar" className="font-semibold text-pink">Back to the cellar</Link>
          </p>
        )}
        {item && (
          <>
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex h-36 w-24 shrink-0 items-center justify-center">
                {item.wine.lableMed || item.wine.lableSM ? <img src={item.wine.lableMed || item.wine.lableSM || ''} alt="" className="bottle max-h-36 w-auto" /> : null}
              </span>
              <div className="min-w-0 flex-[1_1_240px]">
                <div className="text-muted">{item.wine.brewery.name}</div>
                <h1 className="font-serif text-4xl font-semibold leading-tight">{item.wine.name}</h1>
                {item.wine.wine && <div className="mt-1 text-sm text-muted">{wineLine(item.wine.wine)}</div>}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <OrderButton beverageId={item.wine.id} />
                  <ShareButton wine={item.wine} />
                  <Link to={`/wine/${item.wine.id}`} className="text-sm font-semibold text-pink">About this wine</Link>
                </div>
              </div>
            </div>
            {pairing && <FoodIdeas cellarId={item.id} />}
            <section className="panel p-6">
              <CellarForm initial={item} submitLabel="Save" busy={saving} onSubmit={(d) => void save(d)}>
                <Button type="button" variant="ghost" className="h-12 rounded-full" onClick={() => setConfirming(true)}>
                  Remove from cellar
                </Button>
              </CellarForm>
            </section>
          </>
        )}
      </main>
      {confirming && item && (
        <ConfirmDialog
          title={`Remove ${item.wine.name}?`}
          confirmLabel="Remove"
          onConfirm={() => void remove()}
          onCancel={() => setConfirming(false)}
        >
          This takes the wine and its notes out of your cellar. Use Drink one when you open a bottle.
        </ConfirmDialog>
      )}
    </div>
  )
}
