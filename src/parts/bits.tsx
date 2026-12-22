import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react'

export function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, set] = useState(0)
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => set(e.contentRect.width))
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

export const useMedia = (q: string) => {
  const [on, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [q])
  return on
}

export const Title = ({ children, sub }: { children: ReactNode; sub: ReactNode }) => (
  <header className="pt-9 pb-7 sm:pt-16 sm:pb-10">
    <h1 className="text-4xl leading-[1.06] font-bold tracking-[-0.045em] sm:text-[3.4rem]">{children}</h1>
    <p className="mt-4 max-w-[60ch] text-[17px] text-faded">{sub}</p>
  </header>
)

export const Area = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl border bg-paper p-5 sm:p-7 ${className}`}>{title && <h2 className="mb-2 text-xl">{title}</h2>}{children}</section>
)

/** Grows right in green for a profit and left in red for a loss. The number always stands next to it. */
export function Worth({ value, max, dim }: { value: number; max: number; dim?: boolean }) {
  const size = Math.min(1, Math.abs(value) / (max || 1)) * 50
  return (
    <span aria-hidden className={`relative block h-1.5 rounded-full bg-line/60 ${dim ? 'opacity-55' : ''}`}>
      <span className={`absolute inset-y-0 ${value > 0 ? 'left-1/2 rounded-r-full bg-gain' : 'right-1/2 rounded-l-full bg-loss'}`} style={{ width: `${Math.max(Math.abs(value) < 0.5 ? 0 : 2, size)}%` }} />
      <span className="absolute -inset-y-0.5 left-1/2 w-px -translate-x-1/2 bg-edge" />
    </span>
  )
}

/** Text colour for a sum of money. */
export const tone = (v: number) => (v > 0.5 ? 'text-kept' : v < -0.5 ? 'text-lost' : 'text-faded')

export function Range({ label, hint, value, show, ...p }: { label: string; hint?: string; value: number; show: string; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const id = useId()
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4"><label htmlFor={id} className="font-medium">{label}</label><output htmlFor={id} className="fig shrink-0 text-right whitespace-nowrap">{show}</output></div>
      {hint && <p id={id + 'h'} className="text-sm text-faded">{hint}</p>}
      <input id={id} type="range" style={{ '--at': `${((value - p.min) / (p.max - p.min || 1)) * 100}%` } as CSSProperties} aria-describedby={hint ? id + 'h' : undefined} aria-valuetext={show} value={value} min={p.min} max={p.max} step={p.step} onChange={e => p.onChange(+e.target.value)} />
    </div>
  )
}
