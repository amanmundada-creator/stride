/// <reference lib="webworker" />
// Stride's service worker: offline app shell, plus reminder notifications.
// Precache list is injected at build time by vite-plugin-pwa (injectManifest).
import { createHandlerBoundToURL, precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
// Client-side routes (e.g. /goals/abc) load the app shell when offline. /api is never cached.
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/api\//, /\/results\.html$/] }))

self.addEventListener('message', (e) => {
  if (e.data?.type === 'SKIP_WAITING') void self.skipWaiting()
})

// Tapping a reminder opens Stride at the right screen, reusing an open window if there is one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const to = typeof event.notification.data?.to === 'string' ? event.notification.data.to : '/'
  const target = new URL(to.replace(/^\//, ''), self.registration.scope)
  // Mark reminder taps so test mode can tell a prompted open from one the student chose.
  // Nothing else reads this marker, and the app removes it from the address bar.
  if (event.notification.tag.startsWith('stride-reminder:')) target.searchParams.set('from', 'reminder')
  const url = target.href
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) {
      if (w.url.startsWith(self.registration.scope)) {
        await w.focus()
        await w.navigate(url).catch(() => undefined)
        return
      }
    }
    await self.clients.openWindow(url)
  })())
})
