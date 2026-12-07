import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

interface ToastItem { id: number; text: string; sub?: string }
const Ctx = createContext<(text: string, sub?: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [item, setItem] = useState<ToastItem | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const show = useCallback((text: string, sub?: string) => {
    clearTimeout(timer.current)
    setItem({ id: Date.now(), text, sub })
    timer.current = setTimeout(() => setItem(null), 3200)
  }, [])
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 mx-auto flex max-w-[480px] justify-center px-5 lg:bottom-8 lg:left-60 lg:max-w-none">
        {item && (
          <div key={item.id} className="toast-enter rounded-control bg-ink px-5 py-3 text-bg shadow-[var(--shadow-float)]">
            <p className="font-medium">{item.text}</p>
            {item.sub && <p className="text-sm opacity-75">{item.sub}</p>}
          </div>
        )}
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
