import { useMemo, useState } from 'react'
import { Check, AlertTriangle, Square } from 'lucide-react'
import { Badge, Btn } from './ui'
import { FS_TYPES, checkFirstSentence, answerChecks, type FsType } from '../lib/skills/firstSentence'
import { usePublicData } from '../lib/publicData'
import { useCollection } from '../lib/store'
import type { Company } from '../lib/types'

export function FirstSentenceReport({ answer, question, company }: { answer: string; question?: string; company?: string }) {
  const data = usePublicData()
  const mine = useCollection<Company>('companies').items
  const others = useMemo(() => [...new Set([...(data?.companies ?? []).map((c) => c.name), ...mine.map((c) => c.name)])], [data, mine])
  const r = useMemo(() => checkFirstSentence({ answer, question, company, otherCompanies: others }), [answer, question, company, others])
  const more = useMemo(() => answerChecks(answer), [answer])
  const [tab, setTab] = useState<FsType>('업무 강점')
  const [manual, setManual] = useState<Record<number, boolean>>({})
  const [copied, setCopied] = useState('')

  return (
    <div className="space-y-5">
      {!r.first ? <p className="text-sm text-sub">답변의 첫 문장을 입력하면 점검합니다. 소제목은 맨 앞에 [소제목]으로 쓰세요.</p> : (<>
        <div className="rounded-2xl bg-bg p-4 text-sm leading-7">
          {r.subtitle && <div className="mb-1 font-bold text-brand">[{r.subtitle}]</div>}
          <div>{r.first}</div>
          <div className="mt-2 flex items-center gap-2 text-xs text-sub">감지된 유형 {r.type ? <Badge tone="blue">{r.type}</Badge> : <Badge tone="amber">불분명</Badge>}</div>
        </div>
        {[...r.issues, ...more].length === 0 ? <p className="text-sm text-emerald-700">걸리는 곳이 없습니다.</p> : (
          <ul className="space-y-1.5 text-sm">{[...r.issues, ...more].map((i, k) => <li key={k} className={i.level === 'warn' ? 'text-amber-700' : 'text-sub'}>· {i.msg}</li>)}</ul>)}
        <div>
          <div className="mb-2 text-sm font-bold">첫 문장 확인</div>
          <ul className="space-y-1.5 text-sm">{r.checklist.map((c, i) => {
            const on = c.state === 'pass' || (c.state === 'manual' && manual[i])
            return (
              <li key={i} className="flex items-start gap-2">
                {c.state === 'manual'
                  ? <button aria-label="직접 확인" onClick={() => setManual({ ...manual, [i]: !manual[i] })} className="mt-0.5 cursor-pointer">{on ? <Check size={16} className="text-emerald-600" /> : <Square size={16} className="text-sub" />}</button>
                  : c.state === 'pass' ? <Check size={16} className="mt-0.5 text-emerald-600" /> : <AlertTriangle size={16} className="mt-0.5 text-amber-600" />}
                <span className={c.state === 'warn' ? 'text-amber-700' : ''}>{c.label}{c.state === 'manual' && <span className="ml-1 text-xs text-sub">(직접 확인)</span>}</span>
              </li>)
          })}</ul>
        </div>
      </>)}

      <div className="border-t border-line pt-4">
        <div className="mb-2 text-sm font-bold">첫 문장 템플릿 <span className="font-normal text-sub">[ ]를 내 경험으로 바꿔 쓰세요</span></div>
        <div className="mb-3 flex flex-wrap gap-2">{FS_TYPES.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold ${tab === t.key ? 'bg-brand text-white' : 'bg-bg text-[#475467]'}`}>{t.key}</button>))}</div>
        {FS_TYPES.filter((t) => t.key === tab).map((t) => (
          <div key={t.key}>
            <p className="mb-2 text-sm text-sub">{t.core}</p>
            <ul className="space-y-2">{t.templates.map((tp) => (
              <li key={tp} className="flex items-start justify-between gap-3 rounded-xl border border-line p-3 text-sm">
                <span>{tp}</span>
                <Btn onClick={async () => { await navigator.clipboard.writeText(tp); setCopied(tp); setTimeout(() => setCopied(''), 1200) }}>{copied === tp ? '복사됨' : '복사'}</Btn>
              </li>))}</ul>
            <p className="mt-2 text-xs text-sub">{t.tip} 첫 문장 하나로 합격이 정해지지는 않으니 전체 글의 흐름도 함께 점검하세요.</p>
          </div>))}
        <p className="mt-3 text-xs text-sub">답변 전개: 소제목(핵심 키워드) → 첫 문장(결론) → 근거 경험(상황 → 행동 → 결과, 수치) → 마무리(지원 직무에서 어떻게 쓰일지). 문항의 단어는 본문에 그대로 쓰고, 회사명·직무명을 제출 전에 다시 확인하세요.</p>
      </div>
    </div>
  )
}
