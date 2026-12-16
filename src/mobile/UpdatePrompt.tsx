import * as React from "react"

import { Button } from "./Button"

const EVENT = "sw-update-available"

/**
 * Registers the service worker and announces new versions. A new version waits (the PWA plugin runs with
 * skipWaiting off) until the user accepts it in <UpdatePrompt />. Call once at startup, before rendering.
 */
export function registerServiceWorker(url = "/sw.js") {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register(url)
      const notify = (waiting: ServiceWorker) =>
        window.dispatchEvent(new CustomEvent(EVENT, { detail: { registration, waiting } }))
      registration.update()
      setInterval(() => registration.update(), 60 * 60 * 1000)
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed" && navigator.serviceWorker.controller) notify(worker)
        })
      })
      // A worker may still be waiting from a previous page load.
      if (registration.waiting) notify(registration.waiting)
    } catch (err) {
      console.log("SW registration failed:", err)
    }
  })

  // Reload once when the new worker takes over.
  let reloading = false
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) return
    reloading = true
    window.location.reload()
  })
}

/** Blocks the whole screen until a waiting update is applied. Every update is mandatory. */
export function UpdatePrompt({ name }: { name: string }) {
  const [waiting, setWaiting] = React.useState<ServiceWorker | null>(null)
  const [updating, setUpdating] = React.useState(false)

  React.useEffect(() => {
    const h = (e: Event) => setWaiting((e as CustomEvent<{ waiting: ServiceWorker }>).detail.waiting)
    window.addEventListener(EVENT, h)
    return () => window.removeEventListener(EVENT, h)
  }, [])

  if (!waiting) return null
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4">
      <div className="flex w-full max-w-sm flex-col items-center rounded-xl bg-background p-8 text-foreground shadow-2xl">
        <h2 className="mb-2 text-lg font-bold">Update Required</h2>
        <p className="mb-4 text-center text-muted-foreground">A new version of {name} is available. Please update to continue.</p>
        <Button
          className="w-full"
          disabled={updating}
          onClick={() => {
            setUpdating(true)
            waiting.postMessage({ type: "SKIP_WAITING" })
          }}
        >
          {updating ? "Updating..." : "Update Now"}
        </Button>
      </div>
    </div>
  )
}
