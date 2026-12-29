import type { ReactNode } from 'react'
import { X } from 'lucide-react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white border border-line p-5 ${className}`}>{children}</div>
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'ghost' | 'danger' }
export function Btn({ kind = 'ghost', className = '', ...p }: BtnProps) {
  const base = 'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-40 cursor-pointer'
  const k = kind === 'primary' ? 'bg-brand text-white hover:bg-brand-dark'
    : kind === 'danger' ? 'text-red-600 hover:bg-red-50' : 'bg-white border border-line text-ink hover:bg-bg'
  return <button type="button" className={`${base} ${k} ${className}`} {...p} />
}

const TONES: Record<string, string> = {
  gray: 'bg-bg text-sub', blue: 'bg-brand-soft text-brand-dark', green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-700',
}
export function Badge({ children, tone = 'gray' }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-medium ${TONES[tone]}`}>{children}</span>
}

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {desc && <p className="mt-1 text-sm text-sub">{desc}</p>}
      </div>
      <div className="flex gap-2">{actions}</div>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-line bg-white/60 p-10 text-center text-sm text-sub">{children}</div>
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" onMouseDown={onClose}>
      <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="cursor-pointer text-sub hover:text-ink" onClick={onClose} aria-label="닫기"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export const inputCls = 'w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft'

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly T[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="mb-4 flex flex-wrap gap-1.5">
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium ${t === value ? 'bg-ink text-white' : 'bg-white text-sub border border-line hover:text-ink'}`}>
          {t}
        </button>
      ))}
    </div>
  )
}

export const today = () => new Date().toISOString().slice(0, 10)
export function dday(date: string): number | null {
  if (!date) return null
  const d = new Date(date + 'T23:59:59')
  return Math.ceil((d.getTime() - Date.now()) / 86400000)
}
