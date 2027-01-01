// 머리 기호(#, ##, ###, -)를 제목·항목으로 그려 마크다운 기호 없이 보여 준다
export function Rich({ text }: { text: string }) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  return (
    <div>{lines.map((raw, i) => {
      const l = raw.replace(/\s+$/, '')
      if (l.startsWith('### ')) return <div key={i} className="mt-3 font-bold">{l.slice(4)}</div>
      if (l.startsWith('## ')) return <div key={i} className="mt-4 rounded bg-[#f2f4f7] px-2 py-1 font-bold">{l.slice(3)}</div>
      if (l.startsWith('# ')) return <div key={i} className="mt-2 font-extrabold" style={{ fontSize: '1.06em' }}>{l.slice(2)}</div>
      const m = /^(\s*)- (.*)$/.exec(l)
      if (m) return <div key={i} className="flex gap-2" style={{ paddingLeft: m[1].length >= 2 ? '2.2em' : '1em' }}><span>{m[1].length >= 2 ? '–' : '•'}</span><span>{m[2]}</span></div>
      return <div key={i} className="mt-1">{l}</div>
    })}</div>
  )
}

