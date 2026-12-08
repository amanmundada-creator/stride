import { useEffect, useRef, useState } from 'react'
import { Sheet } from '../../ui/Sheet'
import { Button } from '../../ui/Button'

const MAX_EDGE = 1024

/**
 * Live camera only: no gallery or file picker, so proof photos are taken now, of the
 * real thing. The frame is downsized to 1024px and saved as a JPEG.
 */
export function CameraSheet({ open, stepTitle, onClose, onPhoto }: { open: boolean; stepTitle: string; onClose: () => void; onPhoto: (jpeg: Blob) => Promise<void> | void }) {
  const video = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open || shot) return
    let cancelled = false
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser can’t open the camera. Try Chrome or Safari on your phone.')
      return
    }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1600 } }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop())
        streamRef.current = s
        if (video.current) { video.current.srcObject = s; void video.current.play() }
      })
      .catch((e: DOMException) => setError(e.name === 'NotAllowedError'
        ? 'Stride needs the camera for photo proof. Allow camera access for this site in your browser settings, then try again.'
        : 'Couldn’t open the camera. Check that no other app is using it.'))
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [open, shot])

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url) }, [shot])

  const close = () => { setShot(null); setError(null); onClose() }

  const capture = () => {
    const v = video.current
    if (!v || !v.videoWidth) return
    const scale = Math.min(1, MAX_EDGE / Math.max(v.videoWidth, v.videoHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(v.videoWidth * scale)
    c.height = Math.round(v.videoHeight * scale)
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height)
    c.toBlob((b) => b && setShot({ blob: b, url: URL.createObjectURL(b) }), 'image/jpeg', 0.8)
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title="Photo proof"
      footer={shot ? (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => setShot(null)}>Retake</Button>
          <Button disabled={busy} onClick={async () => { setBusy(true); await onPhoto(shot.blob); setBusy(false); close() }}>{busy ? 'Saving…' : 'Use photo'}</Button>
        </div>
      ) : !error && (
        <Button block onClick={capture} aria-label="Take photo">Take photo</Button>
      )}
    >
      <p className="text-muted">Show <strong className="font-medium text-ink">{stepTitle}</strong>: your notes, the instrument, your shoes on the road. Take it now, of the real thing.</p>
      <div className="mt-4 overflow-hidden rounded-card bg-[#100c1c]">
        {error ? (
          <p className="p-6 text-base text-[#fff6ec]" role="alert">{error}</p>
        ) : shot ? (
          <img src={shot.url} alt="Your photo" className="aspect-[3/4] w-full object-cover md:aspect-[4/3]" />
        ) : (
          <video ref={video} playsInline muted className="aspect-[3/4] w-full object-cover md:aspect-[4/3]" aria-label="Camera preview" />
        )}
      </div>
    </Sheet>
  )
}
