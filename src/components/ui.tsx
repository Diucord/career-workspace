import { useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { logoUrl, usePublicData } from '../lib/publicData'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-white p-6 ${className}`}>{children}</div>
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'ghost' | 'danger' }
export function Btn({ kind = 'ghost', className = '', ...p }: BtnProps) {
  const base = 'inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-40 cursor-pointer'
  const k = kind === 'primary' ? 'bg-brand text-white hover:bg-brand-dark'
    : kind === 'danger' ? 'text-red-600 hover:bg-red-50' : 'bg-bg text-ink hover:bg-[#eceef2]'
  return <button type="button" className={`${base} ${k} ${className}`} {...p} />
}

const TONES: Record<string, string> = {
  gray: 'bg-bg text-sub', blue: 'bg-brand-soft text-brand-dark', green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-600', amber: 'bg-amber-50 text-amber-700',
}
export function Badge({ children, tone = 'gray' }: { children: ReactNode; tone?: keyof typeof TONES }) {
  return <span className={`inline-block rounded-lg px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>{children}</span>
}

export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {desc && <p className="mt-2 text-[15px] text-sub">{desc}</p>}
      </div>
      <div className="flex gap-2">{actions}</div>
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl bg-bg p-14 leading-relaxed text-center text-sm text-sub">{children}</div>
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4" onMouseDown={onClose}>
      <div className={`my-8 w-full ${wide ? 'max-w-4xl' : 'max-w-2xl'} rounded-3xl bg-white p-8 shadow-xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button className="cursor-pointer text-sub hover:text-ink" onClick={onClose} aria-label="닫기"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

// 입력 폼용 모달: 수정한 내용이 있으면 저장 없이 닫을 때 확인 팝업을 띄운다
export function FormModal({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: (requestClose: () => void) => ReactNode }) {
  const dirty = useRef(false)
  const requestClose = () => {
    if (!dirty.current || window.confirm('저장하지 않은 변경 내용이 있습니다.\n저장하지 않고 나가면 입력한 내용이 사라집니다. 나갈까요?')) onClose()
  }
  return (
    <Modal title={title} wide={wide} onClose={requestClose}>
      <div onInput={() => { dirty.current = true }} onChange={() => { dirty.current = true }}>{children(requestClose)}</div>
    </Modal>
  )
}

export const searchCls = 'w-full rounded-full bg-bg px-5 py-3 text-sm outline-none transition focus:ring-4 focus:ring-brand-soft'
export const inputCls = 'w-full rounded-xl border border-[#e1e5ea] bg-white px-4 py-3 text-[15px] outline-none transition focus:border-brand focus:ring-4 focus:ring-brand-soft'

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly T[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="mb-6 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <button key={t} onClick={() => onChange(t)}
          className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors ${t === value ? 'bg-ink text-white' : 'bg-bg text-sub hover:bg-[#eceef2] hover:text-ink'}`}>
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

const THUMB = ['#3366ff', '#00a86b', '#f5a524', '#e5484d', '#7c5cfc', '#0ea5e9', '#14b8a6', '#ec4899']
export function CompanyThumb({ name, size = 44 }: { name: string; size?: number }) {
  const data = usePublicData()
  const [failed, setFailed] = useState(false)
  const src = failed ? '' : logoUrl(data?.companies, name)
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0)
  if (src) return (
    <div className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-white" style={{ width: size, height: size }}>
      <img src={src} alt={`${name} 로고`} loading="lazy" onError={() => setFailed(true)} style={{ width: size * 0.62, height: size * 0.62 }} className="object-contain" />
    </div>)
  return (
    <div className="flex shrink-0 items-center justify-center rounded-xl font-bold text-white"
      style={{ width: size, height: size, background: THUMB[h % THUMB.length], fontSize: size * 0.42 }}>
      {(name.trim()[0] ?? '?').toUpperCase()}
    </div>
  )
}
