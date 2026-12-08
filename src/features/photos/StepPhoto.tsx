import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import type { DailyGoal } from '../../shared/types'
import { Sheet } from '../../ui/Sheet'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { IconAlert, IconCamera } from '../../ui/icons'
import { CameraSheet } from './CameraSheet'
import { addPhoto, currentPhotoStreak, removePhoto } from './photos'
import { unlocked } from '../rewards/rewards'
import { useToast } from '../../ui/Toast'

function useObjectUrl(id: string | undefined) {
  const blob = useLiveQuery(() => (id ? db.photoBlobs.get(id) : undefined), [id])
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return setUrl(undefined)
    const u = URL.createObjectURL(new Blob([blob.image], { type: 'image/jpeg' }))
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}

/** The photo control at the end of a step row on Today: camera, or the proof thumbnail. */
export function StepPhoto({ step }: { step: DailyGoal }) {
  const profile = useProfile()
  const photo = useLiveQuery(() => db.stepPhotos.where('stepId').equals(step.id).first(), [step.id])
  const url = useObjectUrl(photo?.id)
  const [camera, setCamera] = useState(false)
  const [viewer, setViewer] = useState(false)
  const rejected = photo?.check === 'not_matched'
  const toast = useToast()

  return (
    <>
      {photo && url ? (
        <button type="button" onClick={() => setViewer(true)} aria-label={`Photo proof for ${step.title}${rejected ? ', didn’t match the step' : ''}`} className="relative mr-3 grid size-11 shrink-0 place-items-center">
          <img src={url} alt="" className={cx('size-10 rounded-control object-cover ring-2', rejected ? 'ring-danger' : 'ring-sun')} />
          {rejected && <IconAlert width={16} height={16} className="absolute -top-0.5 -right-0.5 rounded-full bg-surface text-danger" />}
        </button>
      ) : (
        <button type="button" onClick={() => setCamera(true)} aria-label={`Add photo proof for ${step.title}`} className="mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hoverable">
          <IconCamera width={22} height={22} />
        </button>
      )}

      <CameraSheet open={camera} stepTitle={step.title} onClose={() => setCamera(false)} onPhoto={async (jpeg) => {
        const before = (await currentPhotoStreak()).longest
        await addPhoto(step, jpeg, { check: profile?.photoCheck === true })
        const after = await currentPhotoStreak()
        const fresh = unlocked(after.longest).filter((r) => r.days > before)
        if (fresh.length) toast(`Unlocked: ${fresh.at(-1)!.name}`, `${after.longest}-day photo streak. See You → Rewards.`)
        else toast('Photo proof saved', after.current > 1 ? `${after.current}-day photo streak` : 'Your photo streak has started')
      }} />

      <Sheet open={viewer} onClose={() => setViewer(false)} title="Photo proof" footer={
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={async () => { if (photo) await removePhoto(photo.id); setViewer(false) }}>Remove</Button>
          <Button onClick={() => { setViewer(false); setCamera(true) }}>Retake</Button>
        </div>
      }>
        <p className="font-medium">{step.title}</p>
        {url && <img src={url} alt={`Your photo for ${step.title}`} className="mt-3 max-h-[50dvh] w-full rounded-card object-contain bg-surface-2" />}
        <p className={cx('mt-3 text-sm', rejected ? 'text-danger' : 'text-muted')} role="status">
          {photo?.check === 'checking' && 'Checking the photo…'}
          {photo?.check === 'matched' && `Checked by AI: ${photo.reason ?? 'looks like this step.'}`}
          {photo?.check === 'not_matched' && `${photo.reason ?? 'This doesn’t look like the step.'} It won’t count for your streak. Retake it to try again.`}
          {photo?.check === 'unchecked' && (photo.reason ? `${photo.reason}` : 'Taken with the camera just now. It counts for your photo streak.')}
        </p>
      </Sheet>
    </>
  )
}
