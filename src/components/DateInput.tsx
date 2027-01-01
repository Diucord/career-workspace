import { useEffect, useRef, useState } from 'react'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { inputCls } from './ui'

// 직접 입력(숫자만 치면 2026-03-15 형태로 자동 정리) + 보기 쉬운 달력. 값은 YYYY-MM 또는 YYYY-MM-DD 문자열.
const fmt = (raw: string) => {
  const d = raw.replace(/\D/g, '').slice(0, 8)
  if (d.length <= 4) return d
  if (d.length <= 6) return `${d.slice(0, 4)}-${d.slice(4)}`
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`
}
const pad = (n: number) => String(n).padStart(2, '0')
const WEEK = ['일', '월', '화', '수', '목', '금', '토']

export function DateInput({ value, onChange, required, className = '' }: {
  value: string; onChange: (v: string) => void; required?: boolean; className?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(value || '')
  const today = new Date()
  const [vy, setVy] = useState(m ? +m[1] : today.getFullYear())
  const [vm, setVm] = useState(m ? +m[2] : today.getMonth() + 1)
  useEffect(() => { if (m) { setVy(+m[1]); setVm(+m[2]) } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [value])
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h)
  }, [open])

  const first = new Date(vy, vm - 1, 1).getDay()
  const days = new Date(vy, vm, 0).getDate()
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const sel = m && +m[1] === vy && +m[2] === vm && m[3] ? +m[3] : 0
  const isToday = (d: number) => today.getFullYear() === vy && today.getMonth() + 1 === vm && today.getDate() === d
  const move = (delta: number) => { const d = new Date(vy, vm - 1 + delta, 1); setVy(d.getFullYear()); setVm(d.getMonth() + 1) }
  const pick = (d: number) => { onChange(`${vy}-${pad(vm)}-${pad(d)}`); setOpen(false) }
  const years = Array.from({ length: 50 }, (_, i) => today.getFullYear() + 10 - i)

  return (
    <div ref={ref} className={`relative ${className}`}>
      <input className={inputCls + ' pr-10'} inputMode="numeric" placeholder="YYYY-MM-DD" required={required} maxLength={10}
        value={value} onChange={(e) => onChange(fmt(e.target.value))} />
      <button type="button" aria-label="달력 열기" onClick={() => setOpen((o) => !o)}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-sub hover:bg-bg hover:text-brand"><Calendar size={16} /></button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[296px] rounded-2xl border border-line bg-white p-4 shadow-xl">
          <div className="mb-3 flex items-center gap-1">
            <button type="button" onClick={() => move(-1)} className="rounded-lg p-1.5 hover:bg-bg"><ChevronLeft size={18} /></button>
            <select className="flex-1 rounded-lg border border-line bg-white px-2 py-1.5 text-sm font-semibold" value={vy} onChange={(e) => setVy(+e.target.value)}>
              {years.map((y) => <option key={y} value={y}>{y}년</option>)}
            </select>
            <select className="rounded-lg border border-line bg-white px-2 py-1.5 text-sm font-semibold" value={vm} onChange={(e) => setVm(+e.target.value)}>
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}월</option>)}
            </select>
            <button type="button" onClick={() => move(1)} className="rounded-lg p-1.5 hover:bg-bg"><ChevronRight size={18} /></button>
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center text-sm">
            {WEEK.map((w, i) => <div key={w} className={`py-1 text-xs font-semibold ${i === 0 ? 'text-[#e5484d]' : i === 6 ? 'text-brand' : 'text-sub'}`}>{w}</div>)}
            {cells.map((d, i) => d == null ? <div key={i} /> : (
              <button type="button" key={i} onClick={() => pick(d)}
                className={`mx-auto h-9 w-9 rounded-full text-[14px] transition ${sel === d ? 'bg-brand font-bold text-white' : isToday(d) ? 'border border-brand font-semibold text-brand hover:bg-bg' : 'hover:bg-bg'} ${i % 7 === 0 && sel !== d ? 'text-[#e5484d]' : ''}`}>{d}</button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
            <button type="button" className="font-semibold text-brand" onClick={() => { onChange(`${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`); setOpen(false) }}>오늘</button>
            <button type="button" className="text-sub hover:text-ink" onClick={() => { if (m) onChange(`${m[1]}-${m[2]}`); setOpen(false) }} title="일은 비우고 연-월만 남깁니다">연·월만</button>
            <button type="button" className="text-sub hover:text-ink" onClick={() => { onChange(''); setOpen(false) }}>지우기</button>
          </div>
        </div>
      )}
    </div>
  )
}
