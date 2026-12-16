import * as React from "react"

import { Button } from "./Button"

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

export type Platform = "ios" | "android" | "other"

/** iPadOS 13+ reports itself as a Mac, so tell it apart by touch support. */
const isIpad = () => navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1

export function detectPlatform(): Platform {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || isIpad()) return "ios"
  if (/Android/i.test(ua)) return "android"
  return "other"
}

/** Browsers inside other apps (Instagram, Facebook, WhatsApp...) cannot install anything. */
const inAppBrowser = () => /FBAN|FBAV|Instagram|Line\/|Snapchat|MicroMessenger|Twitter|; wv\)/i.test(navigator.userAgent)

/** True when running as an installed app, or on a desktop browser (nothing to install there). */
export function useIsInstalled(): boolean {
  const [installed, setInstalled] = React.useState(true) // optimistic: avoids flashing the install screen
  React.useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone ||
      document.referrer.includes("android-app://")
    const mobile = detectPlatform() !== "other" || /webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
    setInstalled(Boolean(standalone) || !mobile)
  }, [])
  return installed
}

const icon = "mx-1 inline-block h-4 w-4 align-text-bottom"
const ShareIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={icon} aria-hidden>
    <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
)
const MenuIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={icon} aria-hidden>
    <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
  </svg>
)

const Steps = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="rounded-lg border-2 border-primary/20 bg-primary/10 p-4">
    <p className="mb-3 text-center text-sm font-semibold">{title}</p>
    <ol className="space-y-2 text-left text-sm">{children}</ol>
  </div>
)

const Notice = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-lg border-2 border-yellow-200 bg-yellow-50 p-4 text-center text-sm text-yellow-950">{children}</div>
)

/** Install instructions for this device: a button on Android Chrome, steps for iPhone/iPad, a note for in-app browsers. */
export function InstallPrompt() {
  const [deferred, setDeferred] = React.useState<BeforeInstallPromptEvent | null>(null)
  const platform = detectPlatform()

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

  if (inAppBrowser()) {
    return (
      <Notice>
        <p className="font-semibold">This link opened inside another app.</p>
        <p>Open it in {platform === "ios" ? "Safari" : "Chrome"} (use the app's menu, "Open in browser"), then install from there.</p>
      </Notice>
    )
  }

  if (platform === "ios") {
    const ipad = isIpad() || /iPad/.test(navigator.userAgent)
    return (
      <Steps title={`To install on your ${ipad ? "iPad" : "iPhone"}:`}>
        <li><b>1.</b> Tap the <b>Share</b> button<ShareIcon />{ipad ? "at the top of the screen" : "at the bottom of the screen (in Chrome, next to the address bar)"}</li>
        <li><b>2.</b> Scroll down and tap <b>"Add to Home Screen"</b></li>
        <li><b>3.</b> Tap <b>"Add"</b> in the top right corner</li>
        <li><b>4.</b> Open the app from your home screen</li>
      </Steps>
    )
  }

  if (platform === "android") {
    return (
      <div className="space-y-3">
        {deferred && <Button onClick={install} className="w-full">Install App Now</Button>}
        <Steps title={deferred ? "Or install from the browser menu:" : "To install on your phone:"}>
          <li><b>1.</b> Tap the menu<MenuIcon />at the top right of the browser</li>
          <li><b>2.</b> Tap <b>"Install app"</b> or <b>"Add to Home screen"</b></li>
          <li><b>3.</b> Tap <b>"Install"</b>, then open the app from your home screen</li>
        </Steps>
      </div>
    )
  }

  return (
    <Notice>
      <p className="font-semibold">Open your browser menu and choose "Install app" or "Add to Home screen".</p>
    </Notice>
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
  message,
  children,
}: InstallGateProps) {
  const installed = useIsInstalled()
  if (installed) return <>{children}</>
  const platform = detectPlatform()
  const device = platform === "ios" ? (isIpad() || /iPad/.test(navigator.userAgent) ? "iPad" : "iPhone") : "phone"
  const text = message ?? `Install ${name} on your ${device} for the best experience. It opens like any other app.`
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-primary to-primary/70 p-4">
      <div className="w-full max-w-md space-y-4 rounded-2xl bg-background p-8 text-center text-foreground shadow-2xl">
        {logo ? <img src={logo} alt="" className="mx-auto h-16 w-16 rounded-xl" /> : null}
        <h1 className="text-2xl font-bold">{name}</h1>
        {version ? <p className="text-muted-foreground">Version {version}</p> : null}
        <p className="text-muted-foreground">{text}</p>
        <InstallPrompt />
      </div>
    </div>
  )
}
