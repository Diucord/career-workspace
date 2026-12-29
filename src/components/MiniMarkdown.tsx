import type { ReactNode } from 'react'

const inline = (s: string): ReactNode[] =>
  s.split(/(\*\*[^*]+\*\*)/g).map((p, i) => p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p)

// 이력서 미리보기용 최소 마크다운 렌더러 (제목, 목록, 굵게)
export function MiniMarkdown({ text }: { text: string }) {
  const out: ReactNode[] = []
  text.split('\n').forEach((raw, i) => {
    const line = raw.replace(/\s+$/, '')
    if (!line.trim()) return
    if (line.startsWith('# ')) out.push(<h1 key={i} className="mb-1 text-3xl font-bold tracking-tight">{inline(line.slice(2))}</h1>)
    else if (line.startsWith('## ')) out.push(<h2 key={i} className="mb-3 mt-9 border-b border-line pb-2 text-lg font-bold">{inline(line.slice(3))}</h2>)
    else if (line.startsWith('### ')) out.push(<h3 key={i} className="mb-1 mt-6 text-base font-bold">{inline(line.slice(4))}</h3>)
    else if (/^\s*- /.test(line)) {
      const nested = /^\s+- /.test(line)
      out.push(<div key={i} className={`flex gap-2 text-[15px] leading-7 ${nested ? 'ml-5 text-sub' : 'mt-2'}`}><span className="text-sub">•</span><span>{inline(line.replace(/^\s*- /, ''))}</span></div>)
    } else if (/^\*\*.+\*\*$/.test(line)) out.push(<div key={i} className="mt-3 text-sm font-bold text-sub">{inline(line)}</div>)
    else out.push(<p key={i} className="whitespace-pre-wrap text-[15px] leading-7 text-ink/90">{inline(line)}</p>)
  })
  return <div>{out}</div>
}
