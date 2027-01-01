import { useMemo, useState } from 'react'
import { Badge, Btn, Modal, Tabs } from './ui'
import { AskLLM } from './AskLLM'
import { checkAiTell } from '../lib/skills/aiTell'
import { checkStructure } from '../lib/skills/structure'
import { checkOneLine } from '../lib/skills/oneLine'
import { useCollection, useDoc } from '../lib/store'
import type { Profile, Project } from '../lib/types'

// 프로젝트 한 건을 다듬는 도구: AI 티 제거 · 검수 · (모의) 평가 · 재작성. 규칙 검사는 브라우저 안에서만 돈다.
const FIELDS: [keyof Project, string][] = [
  ['oneLine', '완성한 한 줄'], ['summary', '프로젝트 개요'], ['contribution', '담당 역할·기여'], ['problem', '기술적 문제'],
  ['solution', '설계·구현·의사결정'], ['achievements', '성과'], ['lesson', '레슨런'],
]
const TABS = ['AI 티', '검수', '평가', '재작성'] as const
const NUM = /\d[\d,.]*\s*(%|배|건|개|명|원|만|억|초|ms|분|시간|일|개월|회|곳|종|MB|GB|토큰)?/g
const VAGUE = /(다양한|여러|많은|상당한|크게|대폭|원활|효과적|효율적|최적화|고도화|적극|성공적)/g

const val = (p: Project, k: keyof Project) => (typeof p[k] === 'string' ? (p[k] as string) : '')

export function ProjectPolish({ project, onClose }: { project: Project; onClose: () => void }) {
  const { update } = useCollection<Project>('projects')
  const [profile] = useDoc<Profile>('profile', { name: '', email: '', phone: '', links: '', summary: '' })
  const [tab, setTab] = useState<(typeof TABS)[number]>('AI 티')
  const [ask, setAsk] = useState<'rewrite' | 'eval' | 'review' | ''>('')
  const [facts, setFacts] = useState('')
  const [prev, setPrev] = useState<Partial<Project> | null>(null)
  const [verified, setVerified] = useState<Record<string, boolean>>({})
  const p = project

  // 기술 글에서는 줄머리 불릿(·)과 괄호 영어 병기(기술 용어)가 정상이라 검사에서 뺀다
  const tell = useMemo(() => FIELDS.map(([k, label]) => {
    const text = val(p, k); const r = checkAiTell(text)
    const findings = r.findings.filter((f) => f.rule !== '괄호 영어 병기' && !(f.rule === '중간점(·)' && /(^|\n)\s*$/.test(text.slice(0, f.start))))
    return { k, label, r: { ...r, findings } }
  }).filter((x) => val(p, x.k).trim()), [p])
  const tellCount = tell.reduce((n, x) => n + x.r.findings.length, 0)
  const tellHigh = tell.reduce((n, x) => n + x.r.findings.filter((f) => f.severity === 'high').length, 0)
  const tellMid = tell.reduce((n, x) => n + x.r.findings.filter((f) => f.severity === 'mid').length, 0)
  const struct = useMemo(() => checkStructure([p], profile).projects[0]?.issues ?? [], [p, profile])
  const oneIssues = p.oneLine?.trim() ? checkOneLine(p.oneLine) : []
  const all = FIELDS.map(([k]) => val(p, k)).join('\n')
  const nums = useMemo(() => [...new Set([...all.matchAll(NUM)].map((m) => m[0].trim()).filter((s) => /\d/.test(s) && s.length > 1))], [all])
  const vague = useMemo(() => [...new Set([...all.matchAll(VAGUE)].map((m) => m[0]))], [all])

  // 모의 평가 (규칙 기반). 합격 가능성이 아니라 "이 항목이 얼마나 채워져 있고 구체적인가"만 본다.
  const score = useMemo(() => {
    const ach = p.achievements || ''
    const n = (ach.match(NUM) || []).filter((s) => /\d/.test(s)).length
    const items = [
      { t: '구체성 (수치·기준)', s: n >= 3 ? 20 : n === 2 ? 16 : n === 1 ? 11 : 3, note: n ? `성과에 수치 ${n}개` : '성과에 수치가 없습니다' },
      { t: '구조 (문제→해결→성과)', s: [p.problem, p.solution, p.achievements].filter((x) => x?.trim()).length * 6 + (p.lesson?.trim() ? 2 : 0), note: `${[p.problem, p.solution, p.achievements].filter((x) => x?.trim()).length}/3 칸 작성` },
      { t: '개인 기여 명확성', s: !p.contribution?.trim() ? 2 : /(직접|담당|제가|설계|구현|개발했|구축|도입)/.test(p.contribution) ? (p.contribution.length >= 40 ? 20 : 14) : 8, note: p.contribution?.trim() ? `${p.contribution.length}자` : '비어 있음' },
      { t: '증빙·재현 가능성', s: p.evidence?.trim() ? 18 : 6, note: p.evidence?.trim() ? '증빙 기재됨' : '증빙 링크·산출물 없음' },
      { t: '문체 (AI 티·모호어)', s: Math.max(0, 20 - tellHigh * 3 - Math.min(tellMid, 8) - Math.min(vague.length, 4)), note: `AI 티 ${tellCount}건 · 모호어 ${vague.length}개` },
    ]
    return { items, total: items.reduce((a, x) => a + x.s, 0) }
  }, [p, tellHigh, tellMid, tellCount, vague])

  const body = FIELDS.map(([k, l]) => `[${l}]\n${val(p, k) || '(비어 있음)'}`).join('\n\n')
  const head = `프로젝트: ${p.name}\n회사/소속: ${p.company}\n기간: ${p.start} ~ ${p.end}\n역할: ${p.role}\n기술 스택: ${p.techStack.join(', ')}`

  const rewritePrompt = `너는 한국어 이력서 편집자야. 아래 프로젝트 항목을 사람이 직접 쓴 것처럼 자연스럽게 다시 써줘.

[지켜야 할 것]
1. 원문과 [참고 사실]에 없는 사실·수치·고유명사·기술을 절대 추가하거나 바꾸지 마. 수치는 원문 그대로 유지해. 모르면 비워 둬.
2. 다음 AI 티를 없애: 시너지·가치 창출·혁신적·역량 강화·체득·고도화·도출·제고·극대화 같은 거창한 단어, "성공적으로/효과적으로/다양한" 같은 모호어, 명사만 줄줄이 붙인 개조식, 같은 길이로 반복되는 문장, 번역투("~를 통해 ~를 달성").
3. 주어와 동사가 있는 문장으로 쓰고, 문장 길이를 섞어. 실제로 한 행동("무엇을 어떻게 바꿨다")을 먼저 쓰고 결과는 그 뒤에 붙여.
4. 구조: 기술적 문제(왜 이 일이 필요했나) → 설계·구현·의사결정(어떤 선택지 중 무엇을 왜 골랐나) → 성과(전/후, 기준). 개인 기여는 팀이 한 일과 구분해.
5. "완성한 한 줄"은 [어떤 일을 하는 곳의][무엇을 만들거나 바꿔][어떤 변화를 냈다] 세 요소를 한 문장으로.
6. 각 칸은 원문 분량의 120%를 넘기지 마.

[출력] 설명 없이 JSON 객체 하나만. 키는 oneLine, summary, contribution, problem, solution, achievements, lesson 중 원문에 있던 칸만.

${head}

${body}

[참고 사실]
${facts.trim() || '(없음)'}

[현재 걸린 AI 티]
${tell.flatMap((x) => x.r.findings.slice(0, 6).map((f) => `- ${x.label}: "${f.text}" → ${f.suggestion ?? f.message}`)).join('\n') || '(없음)'}`

  const evalPrompt = `너는 AI·백엔드 엔지니어 채용 면접관이야. 아래 프로젝트 항목을 평가해줘. 이것은 모의 평가이며 합격 가능성을 예측하지 않아.

다음 5개 항목을 각각 1~5점과 근거 한 줄로 평가해: ① 문제의 구체성 ② 설계 판단의 타당성 ③ 개인 기여의 명확성 ④ 성과의 검증 가능성 ⑤ 직무 관련성.
그다음 (a) 가장 강한 문장 1개, (b) 가장 의심스러운 문장 2개와 이유, (c) 면접에서 물을 꼬리질문 5개를 써줘. 원문에 없는 내용은 추측하지 말고 "근거 없음"이라고 써.

${head}

${body}`

  const reviewPrompt = `너는 이 프로젝트를 처음 보는 현업 엔지니어 리뷰어야. 아래 항목을 검수해서 ① 사실 확인이 필요한 수치·주장, ② 과장되거나 모호한 표현, ③ 빠진 정보(전/후 기준, 기간, 규모, 내 역할), ④ 고친 문장 제안을 표로 정리해줘. 원문에 없는 사실은 만들지 마.

${head}

${body}`

  const applyRewrite = (out: string) => {
    const m = out.match(/\{[\s\S]*\}/)
    if (!m) return '응답에서 JSON을 찾지 못했습니다. 직접 복사해 쓰세요.'
    try {
      const o = JSON.parse(m[0]) as Record<string, unknown>
      const patch: Partial<Project> = {}; const before: Partial<Project> = {}
      for (const [k] of FIELDS) if (typeof o[k] === 'string' && (o[k] as string).trim()) { (patch as Record<string, string>)[k] = o[k] as string; (before as Record<string, string>)[k] = val(p, k) }
      if (!Object.keys(patch).length) return '적용할 칸이 없습니다.'
      setPrev(before); update(p.id, patch)
      return `${Object.keys(patch).length}칸을 적용했어요. 사실·수치가 그대로인지 확인하세요.`
    } catch { return 'JSON을 해석하지 못했습니다. 직접 복사해 쓰세요.' }
  }

  return (
    <Modal title={`다듬기 · ${p.name}`} onClose={onClose}>
      <div className="space-y-4">
        <Tabs tabs={TABS} value={tab} onChange={setTab} />
        {tab === 'AI 티' && (
          <div className="space-y-3">
            <p className="text-sm text-sub">규칙으로 AI가 쓴 티가 나는 표현을 찾습니다(외부 전송 없음). 찾은 표현은 직접 고치거나 "재작성" 탭에서 한 번에 고칠 수 있어요.</p>
            {tell.length === 0 && <p className="text-sm text-sub">검사할 글이 없습니다.</p>}
            {tell.map((x) => (
              <div key={x.k} className="rounded-2xl border border-line p-4">
                <div className="mb-1 flex items-center gap-2 font-bold">{x.label}{x.r.findings.length ? <Badge tone="amber">{x.r.findings.length}건</Badge> : <Badge tone="green">이상 없음</Badge>}</div>
                <ul className="space-y-1 text-sm text-sub">{x.r.findings.slice(0, 8).map((f, i) => <li key={i}>· <b className="text-ink">"{f.text}"</b> — {f.suggestion ?? f.message}</li>)}</ul>
                {x.r.notes.length > 0 && <p className="mt-1 text-xs text-sub">{x.r.notes.join(' ')}</p>}
              </div>))}
            <Btn kind="primary" onClick={() => setTab('재작성')}>재작성 탭으로</Btn>
          </div>)}
        {tab === '검수' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-line p-4">
              <div className="mb-1 font-bold">구조·빈칸 점검</div>
              {[...struct, ...oneIssues.map((i) => ({ level: i.level, msg: `한 줄: ${i.message}` }))].length === 0 ? <p className="text-sm text-sub">걸리는 항목이 없습니다.</p> :
                <ul className="space-y-1 text-sm text-sub">{[...struct, ...oneIssues.map((i) => ({ level: i.level, msg: `한 줄: ${i.message}` }))].map((i, k) => <li key={k}>{i.level === 'warn' ? '⚠️' : 'ℹ️'} {i.msg}</li>)}</ul>}
            </div>
            <div className="rounded-2xl border border-line p-4">
              <div className="mb-1 font-bold">수치·주장 사실 확인 <span className="text-xs font-normal text-sub">(직접 체크 — 근거 자료가 있는 것만)</span></div>
              {nums.length === 0 ? <p className="text-sm text-sub">글에 수치가 없습니다.</p> :
                <div className="flex flex-wrap gap-2">{nums.map((n) => (
                  <label key={n} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${verified[n] ? 'border-brand bg-brand/5 text-brand' : 'border-line'}`}>
                    <input type="checkbox" checked={!!verified[n]} onChange={(e) => setVerified((v) => ({ ...v, [n]: e.target.checked }))} />{n}</label>))}</div>}
              <p className="mt-2 text-xs text-sub">{nums.length ? `${nums.filter((n) => verified[n]).length}/${nums.length}개 확인함. ` : ''}출처를 대지 못하는 수치는 빼는 편이 안전합니다.</p>
            </div>
            <div className="rounded-2xl border border-line p-4">
              <div className="mb-1 font-bold">모호어 {vague.length > 0 ? <Badge tone="amber">{vague.length}개</Badge> : <Badge tone="green">없음</Badge>}</div>
              {vague.length > 0 && <p className="text-sm text-sub">{vague.join(', ')} — 전/후 기준이나 실제 행동으로 바꾸세요.</p>}
            </div>
            <Btn kind="primary" onClick={() => setAsk('review')}>리뷰어 검토 실행 (LLM)</Btn>
          </div>)}
        {tab === '평가' && (
          <div className="space-y-4">
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">모의 평가입니다. 칸이 얼마나 채워지고 구체적인지를 규칙으로 센 값이며, 합격 가능성이 아닙니다.</p>
            <div className="flex items-end gap-3"><div className="text-4xl font-extrabold text-brand">{score.total}</div><div className="pb-1 text-sm text-sub">/ 100 (모의)</div></div>
            <div className="space-y-2">{score.items.map((x) => (
              <div key={x.t}><div className="mb-1 flex justify-between text-sm"><b>{x.t}</b><span className="text-sub">{x.s}/20 · {x.note}</span></div>
                <div className="h-2 rounded-full bg-bg"><div className="h-2 rounded-full bg-brand" style={{ width: `${x.s * 5}%` }} /></div></div>))}</div>
            <Btn kind="primary" onClick={() => setAsk('eval')}>면접관 평가 실행 (LLM · 모의)</Btn>
          </div>)}
        {tab === '재작성' && (
          <div className="space-y-4">
            <p className="text-sm text-sub">원문의 사실·수치는 그대로 두고 AI 티와 모호어를 없애 다시 씁니다. 모든 칸의 내용이 전송되므로, 회사 내부 수치·고객사명은 가린 상태인지 확인하세요.</p>
            <div>
              <div className="mb-1 text-sm font-semibold text-sub">참고 사실 (선택) — 인수인계서·메모 등에서 확실한 것만 붙여 넣기</div>
              <textarea className="w-full rounded-xl border border-line p-3 text-sm" rows={5} value={facts} onChange={(e) => setFacts(e.target.value)} placeholder="여기에 적은 사실만 새로 사용할 수 있어요." />
            </div>
            <div className="flex gap-2">
              <Btn kind="primary" onClick={() => setAsk('rewrite')}>재작성 실행 (LLM)</Btn>
              {prev && <Btn onClick={() => { update(p.id, prev); setPrev(null) }}>방금 적용 되돌리기</Btn>}
            </div>
          </div>)}
      </div>
      {ask === 'rewrite' && <AskLLM title="프로젝트 재작성" prompt={rewritePrompt} onClose={() => setAsk('')} apply={{ label: '결과를 프로젝트에 적용', run: applyRewrite }} />}
      {ask === 'eval' && <AskLLM title="면접관 평가 (모의)" prompt={evalPrompt} onClose={() => setAsk('')} />}
      {ask === 'review' && <AskLLM title="리뷰어 검토" prompt={reviewPrompt} onClose={() => setAsk('')} />}
    </Modal>
  )
}
