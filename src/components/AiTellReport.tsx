import { useMemo } from 'react'
import { checkAiTell, type Severity } from '../lib/skills/aiTell'
import { Badge } from './ui'

const TONE: Record<Severity, 'red' | 'amber' | 'gray'> = { high: 'red', mid: 'amber', info: 'gray' }
const MARK: Record<Severity, string> = { high: 'bg-red-100', mid: 'bg-amber-100', info: 'bg-gray-100' }

export function AiTellReport({ text }: { text: string }) {
  const r = useMemo(() => checkAiTell(text), [text])
  if (!text.trim()) return <p className="text-sm text-sub">검사할 텍스트를 입력하세요.</p>

  // 하이라이트: 겹치는 구간은 먼저 시작한 것만 표시
  const parts: React.ReactNode[] = []
  let pos = 0
  for (const f of r.findings) {
    if (f.start < pos) continue
    parts.push(text.slice(pos, f.start))
    parts.push(<mark key={f.start} className={`${MARK[f.severity]} rounded px-0.5`} title={f.rule}>{text.slice(f.start, f.end)}</mark>)
    pos = f.end
  }
  parts.push(text.slice(pos))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 text-xs text-sub">
        <span>{r.stats.chars}자</span><span>문장 {r.stats.sentences}개</span>
        <span>평균 {r.stats.avgLen}자 (최소 {r.stats.minLen} / 최대 {r.stats.maxLen})</span><span>쉼표 {r.stats.commas}개</span>
        <span>숫자 {r.stats.hasNumbers ? '있음' : '없음'}</span>
      </div>
      <div className="whitespace-pre-wrap rounded-xl bg-bg p-4 text-sm leading-relaxed">{parts}</div>
      {r.notes.map((n) => <p key={n} className="rounded-lg bg-brand-soft p-3 text-sm text-brand-dark">{n}</p>)}
      {r.findings.length > 0 && (
        <ul className="space-y-2">
          {r.findings.map((f, i) => (
            <li key={i} className="rounded-xl border border-line p-3 text-sm">
              <div className="mb-1 flex items-center gap-2"><Badge tone={TONE[f.severity]}>{f.rule}</Badge><b className="break-all">{f.text.length > 60 ? f.text.slice(0, 60) + '…' : f.text}</b></div>
              <div className="text-sub">{f.message}</div>
              {f.suggestion && <div className="mt-0.5">→ {f.suggestion}</div>}
            </li>))}
        </ul>
      )}
      <p className="text-xs text-sub">규칙 기반 검사라 오탐이 있을 수 있습니다. 개발 문서의 기술 용어는 예외일 수 있고, 이 결과는 AI 작성 여부 판정이 아닙니다.</p>
    </div>
  )
}
