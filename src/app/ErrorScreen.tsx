import { isRouteErrorResponse, useRouteError } from 'react-router'
import { SunMark } from '../ui/SunMark'

/**
 * Shown instead of a blank crash. Browser storage errors (Safari can lose its database
 * connection after an update) usually clear with a reload, so that's the main action.
 * Nothing is deleted from here.
 */
export function ErrorScreen() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error instanceof Error ? error.message : String(error)
  const storage = /cursor|indexeddb|database|transaction|UnknownError|InvalidState/i.test(message)
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-5 py-10">
      <SunMark className="size-10 text-ink" />
      <h1 className="mt-4 font-display text-2xl font-semibold">Something went wrong on this screen</h1>
      <p className="mt-2 text-muted">
        {storage
          ? 'Your browser’s storage had a hiccup. Your goals and journal are still saved on this device. Reloading usually fixes it.'
          : 'Your goals and journal are still saved on this device. Reloading usually fixes it.'}
      </p>
      <button type="button" onClick={() => window.location.reload()} className="mt-8 inline-flex min-h-13 items-center justify-center rounded-control bg-accent px-5 font-semibold text-accent-ink press">Reload Stride</button>
      <a href={import.meta.env.BASE_URL} className="mt-2 inline-flex min-h-13 items-center justify-center rounded-control px-5 font-medium hoverable">Go to Today</a>
      <details className="mt-6 text-sm text-muted">
        <summary className="min-h-11 cursor-pointer">Details for the developer</summary>
        <p className="mt-1 break-words">{message}</p>
      </details>
    </main>
  )
}
