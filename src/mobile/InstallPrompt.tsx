import * as React from "react"

import { Button } from "./Button"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

/** True when running as an installed app, or on a desktop browser (nothing to install there). */
export function useIsInstalled(): boolean {
  const [installed, setInstalled] = React.useState(true) // optimistic: avoids flashing the install screen
  React.useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone ||
      document.referrer.includes("android-app://")
    const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    setInstalled(Boolean(standalone) || !mobile)
  }, [])
  return installed
}

const ShareIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="mx-1 inline-block h-4 w-4"
    aria-hidden
  >
    <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
)

/** Install instructions for the current browser: a button where the browser allows it, steps on iOS, a hint elsewhere. */
export function InstallPrompt() {
  const [deferred, setDeferred] = React.useState<BeforeInstallPromptEvent | null>(null)
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)

  React.useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    window.addEventListener("beforeinstallprompt", h)
    return () => window.removeEventListener("beforeinstallprompt", h)
  }, [])

  const install = async () => {
    if (!deferred) return
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    if (outcome === "accepted") setDeferred(null)
  }

  if (ios) {
    return (
      <div className="rounded-lg border-2 border-primary/20 bg-primary/10 p-4">
        <p className="mb-3 text-center text-sm font-semibold">To install on iPhone/iPad:</p>
        <ol className="space-y-2 text-left text-sm">
          <li><b>1.</b> Tap the <b>Share</b> button<ShareIcon />at the bottom of your screen</li>
          <li><b>2.</b> Scroll down and tap <b>"Add to Home Screen"</b></li>
          <li><b>3.</b> Tap <b>"Add"</b> in the top right corner</li>
        </ol>
      </div>
    )
  }
  if (deferred) {
    return <Button onClick={install} className="w-full">Install App Now</Button>
  }
  return (
    <div className="rounded-lg border-2 border-yellow-200 bg-yellow-50 p-4 text-center text-sm text-yellow-950">
      <p className="font-semibold">Please check if the app is already installed on your phone.</p>
      <p className="font-semibold">It may take a moment to install if you've tapped "Install App".</p>
      <p>Otherwise open your browser menu and choose "Install app" / "Add to Home screen" (Chrome, Edge or Safari).</p>
    </div>
  )
}

export interface InstallGateProps {
  /** App name shown as the heading. */
  name: string
  /** Logo image URL. Optional. */
  logo?: string
  /** App version, shown under the name. Optional. */
  version?: string
  /** Text under the version. */
  message?: React.ReactNode
  /** What to show once the app is installed (or on desktop). */
  children: React.ReactNode
}

/** Shows a full-screen install page on a phone browser, and `children` once installed or on desktop. */
export function InstallGate({
  name,
  logo,
  version,
  message = "For the best experience, please install this app on your device.",
  children,
}: InstallGateProps) {
  const installed = useIsInstalled()
  if (installed) return <>{children}</>
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-primary to-primary/70 p-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-background p-8 text-center text-foreground shadow-2xl">
        {logo ? <img src={logo} alt="" className="mx-auto h-16 w-16 rounded-xl" /> : null}
        <h1 className="text-2xl font-bold">{name}</h1>
        {version ? <p className="text-muted-foreground">Version {version}</p> : null}
        <p className="text-muted-foreground">{message}</p>
        <InstallPrompt />
      </div>
    </div>
  )
}
