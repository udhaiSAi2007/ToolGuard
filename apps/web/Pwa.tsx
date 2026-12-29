'use client'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'

type InstallEvent = Event & { prompt(): Promise<unknown> }
const Install = createContext<(() => void) | null>(null)

export function InstallButton() {
  const install = useContext(Install)
  return (
    install && (
      <button className="install-app" onClick={install}>
        <Download size={17} />
        Install ToolGuard
      </button>
    )
  )
}

export function Pwa({ children }: { children: React.ReactNode }) {
  const prompt = useRef<InstallEvent | null>(null)
  const guide = useRef<HTMLDialogElement>(null)
  const [available, setAvailable] = useState(false)
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !window.isSecureContext) return
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {})
    }
    const standalone = matchMedia('(display-mode: standalone)')
    const update = () =>
      setAvailable(!standalone.matches && !(navigator as Navigator & { standalone?: boolean }).standalone)
    const ready = (event: Event) => {
      event.preventDefault()
      prompt.current = event as InstallEvent
    }
    const installed = () => {
      prompt.current = null
      setAvailable(false)
      guide.current?.close()
    }
    update()
    standalone.addEventListener('change', update)
    window.addEventListener('beforeinstallprompt', ready)
    window.addEventListener('appinstalled', installed)
    return () => {
      standalone.removeEventListener('change', update)
      window.removeEventListener('beforeinstallprompt', ready)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])
  function install() {
    const event = prompt.current
    prompt.current = null
    if (event) void event.prompt().catch(() => guide.current?.showModal())
    else guide.current?.showModal()
  }
  return (
    <Install.Provider value={available ? install : null}>
      {children}
      <dialog className="install-guide" ref={guide} aria-labelledby="install-title">
        <h2 id="install-title">Install ToolGuard</h2>
        <p>
          <b>Android</b> · Open Chrome’s ⋮ menu, choose Add to Home screen, then Install.
        </p>
        <p>
          <b>iPhone or iPad</b> · In Safari, tap Share, then Add to Home Screen. Enable Open as Web App if
          shown and tap Add.
        </p>
        <p>Your workspace needs an internet connection.</p>
        <button className="btn primary" onClick={() => guide.current?.close()}>
          Got it
        </button>
      </dialog>
    </Install.Provider>
  )
}
