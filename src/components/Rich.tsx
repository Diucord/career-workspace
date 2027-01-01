import type { ReactNode } from 'react'

// 머리 기호(#, ##, ###, -, ①)를 제목·항목으로 그리고 **굵게**를 처리해 마크다운 기호 없이 보여 준다
const inline = (t: string): ReactNode[] => t.split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? <b key={i}>{x}</b> : x))

export function Rich({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  return (
    <div>{lines.map((raw, i) => {
      const l = raw.replace(/\s+$/, '')
      if (l.startsWith('### ')) return <div key={i} className="mt-3 font-bold">{inline(l.slice(4))}</div>
      if (l.startsWith('## ')) return <div key={i} className="mt-4 rounded bg-[#f2f4f7] px-2 py-1 font-bold">{inline(l.slice(3))}</div>
      if (l.startsWith('# ')) return <div key={i} className="mt-2 font-extrabold" style={{ fontSize: '1.06em' }}>{inline(l.slice(2))}</div>
      if (/^[①-⑳]\s/.test(l)) return <div key={i} className="mt-4 font-bold first:mt-0">{inline(l)}</div>
      const m = /^(\s*)- (.*)$/.exec(l)
      if (m) return <div key={i} className="flex gap-2" style={{ paddingLeft: m[1].length >= 2 ? '2.2em' : '1em' }}><span>{m[1].length >= 2 ? '–' : '•'}</span><span>{inline(m[2])}</span></div>
      return <div key={i} className="mt-1">{inline(l)}</div>
    })}</div>
  )
}
