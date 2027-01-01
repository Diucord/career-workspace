import { useMemo, useState } from 'react'
import { Badge, Btn, Modal, inputCls } from './ui'
import { AutoTextarea } from './AutoTextarea'
import { AskLLM } from './AskLLM'
import { checkAiTell } from '../lib/skills/aiTell'

// 글 한 칸을 다듬는 도구. 검사(AI 티·모호어·수치) → 재작성(LLM 또는 직접 붙여넣기) → 이전/이후 비교 → 적용.
const NUM = /(?<![A-Za-z0-9-])\d[\d,.]*\s*(%|배|건|개|명|원|만|억|초|ms|분|시간|일|개월|회|곳|종|MB|GB|토큰|장|점)?/g
const VAGUE = /(다양한|여러|많은|상당한|크게|대폭|원활|효과적|효율적|최적화|고도화|적극|성공적)/g

const nums = (t: string) => [...new Set([...t.matchAll(NUM)].map((m) => m[0].trim()).filter((s) => /\d/.test(s) && s.length > 1))]
const vagues = (t: string) => [...new Set([...t.matchAll(VAGUE)].map((m) => m[0]))]
function tell(t: string) {
  const r = checkAiTell(t)
  return r.findings.filter((f) => f.rule !== '괄호 영어 병기' && f.rule !== '중간점(·)')
}
const sentences = (t: string) => t.split(/\n+|(?<=[.!?。]|다\.)\s+/).map((s) => s.trim()).filter(Boolean)

// 문장 단위 LCS 비교: 같은 문장은 그대로, 사라진 문장은 이전 쪽, 새 문장은 이후 쪽에 색을 칠한다.
function diff(a: string[], b: string[]) {
  const n = a.length, m = b.length
  const L = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const A: { t: string; c: boolean }[] = [], B: { t: string; c: boolean }[] = []
  let i = 0, j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) { A.push({ t: a[i], c: false }); B.push({ t: b[j], c: false }); i++; j++ }
    else if (L[i + 1][j] >= L[i][j + 1]) A.push({ t: a[i++], c: true })
    else B.push({ t: b[j++], c: true })
  }
  while (i < n) A.push({ t: a[i++], c: true })
  while (j < m) B.push({ t: b[j++], c: true })
  return { A, B }
}

export function TextPolish({ label, value, onApply, onClose }: { label: string; value: string; onApply: (v: string) => void; onClose: () => void }) {
  const [facts, setFacts] = useState('')
  const [draft, setDraft] = useState('')
  const [ask, setAsk] = useState<'rewrite' | 'review' | ''>('')
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  const before = useMemo(() => ({ tell: tell(value), nums: nums(value), vague: vagues(value) }), [value])
  const has = draft.trim().length > 0
  const after = useMemo(() => (has ? { tell: tell(draft), nums: nums(draft), vague: vagues(draft) } : null), [draft, has])
  const lost = after ? before.nums.filter((n) => !after.nums.includes(n)) : []
  const added = after ? after.nums.filter((n) => !before.nums.includes(n)) : []
  const d = useMemo(() => (has ? diff(sentences(value), sentences(draft)) : null), [value, draft, has])

  const rewritePrompt = `너는 한국어 이력서 편집자야. 아래 글을 사람이 직접 쓴 것처럼 자연스럽게 다시 써줘.

[지켜야 할 것]
1. 원문과 [참고 사실]에 없는 사실·수치·고유명사·기술을 추가하거나 바꾸지 마. 수치는 원문 그대로 둬.
2. 시너지·가치 창출·혁신적·역량 강화·체득·고도화·도출·제고·극대화 같은 거창한 단어와 "성공적으로/효과적으로/다양한" 같은 모호어를 빼.
3. 주어와 동사가 있는 문장으로 쓰고 문장 길이를 섞어. 한 일을 먼저, 결과를 뒤에 써.
4. 원문의 줄바꿈·항목 구조와 분량(120% 이내)을 지켜.
5. 설명 없이 고친 글 본문만 출력해.

[글의 종류] ${label}

[원문]
${value}

[참고 사실]
${facts.trim() || '(없음)'}

[현재 걸린 AI 티]
${before.tell.slice(0, 8).map((f) => `- "${f.text}" → ${f.suggestion ?? f.message}`).join('\n') || '(없음)'}`

  const reviewPrompt = `너는 이 글을 처음 읽는 현업 리뷰어야. 아래 글에서 ① 사실 확인이 필요한 수치·주장 ② 과장·모호한 표현 ③ 빠진 정보 ④ 고친 문장 제안을 표로 정리해줘. 원문에 없는 사실은 만들지 마.

[글의 종류] ${label}

${value}`

  const Stat = ({ t, a, b, good }: { t: string; a: number; b?: number; good?: boolean }) => (
    <div className="rounded-xl bg-bg px-4 py-3 text-sm"><div className="text-xs text-sub">{t}</div>
      <div className="mt-0.5 font-bold">{a}{b !== undefined && <> <span className="text-sub">→</span> <span className={good ? 'text-emerald-700' : 'text-amber-700'}>{b}</span></>}</div></div>)

  return (
    <Modal title={`다듬기 · ${label}`} onClose={onClose} wide>
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 font-bold">1. 검사</h3>
          <div className="grid grid-cols-3 gap-2">
            <Stat t="AI 티 표현" a={before.tell.length} b={after?.tell.length} good={!!after && after.tell.length <= before.tell.length} />
            <Stat t="모호어" a={before.vague.length} b={after?.vague.length} good={!!after && after.vague.length <= before.vague.length} />
            <Stat t="수치" a={before.nums.length} b={after?.nums.length} good={!!after && lost.length === 0 && added.length === 0} />
          </div>
          {before.tell.length > 0 && <ul className="mt-3 space-y-1 text-sm text-sub">{before.tell.slice(0, 8).map((f, i) => <li key={i}>· <b className="text-ink">"{f.text}"</b> — {f.suggestion ?? f.message}</li>)}</ul>}
          {before.vague.length > 0 && <p className="mt-2 text-sm text-sub">모호어: {before.vague.join(', ')}</p>}
          {before.nums.length > 0 && (
            <div className="mt-3"><div className="mb-1 text-xs font-semibold text-sub">수치 확인 (근거 자료가 있는 것만 체크)</div>
              <div className="flex flex-wrap gap-2">{before.nums.map((n) => (
                <label key={n} className={`flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${checked[n] ? 'border-brand bg-brand/5 text-brand' : 'border-line'}`}>
                  <input type="checkbox" checked={!!checked[n]} onChange={(e) => setChecked((v) => ({ ...v, [n]: e.target.checked }))} />{n}</label>))}</div></div>)}
          {before.tell.length === 0 && before.vague.length === 0 && <p className="mt-2 text-sm text-emerald-700">규칙으로 잡히는 표현은 없습니다.</p>}
        </section>

        <section>
          <h3 className="mb-2 font-bold">2. 재작성</h3>
          <div className="mb-1 text-xs font-semibold text-sub">참고 사실 (선택) — 확실한 것만 붙여 넣기</div>
          <textarea className={inputCls} rows={2} value={facts} onChange={(e) => setFacts(e.target.value)} placeholder="여기에 적은 사실만 새로 사용할 수 있어요." />
          <div className="mt-2 flex flex-wrap gap-2">
            <Btn kind="primary" onClick={() => setAsk('rewrite')}>LLM으로 재작성</Btn>
            <Btn onClick={() => setAsk('review')}>LLM 검수</Btn>
            <Btn onClick={() => setDraft(value)}>내가 직접 고치기</Btn>
          </div>
          <p className="mt-2 text-xs text-sub">LLM 없이도 됩니다. 아래 제안 칸에 고친 글을 직접 쓰거나 다른 곳에서 만든 글을 붙여 넣으면 같은 검사가 돌아갑니다.</p>
        </section>

        <section>
          <h3 className="mb-2 font-bold">3. 최종 제안 <span className="text-xs font-normal text-sub">이전과 이후 비교</span></h3>
          <AutoTextarea className={inputCls} rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="재작성 결과가 여기에 들어옵니다. 직접 고쳐도 됩니다." />
          {d && after && (<>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-line p-4"><div className="mb-2 flex items-center gap-2 text-xs font-bold text-sub">이전 <Badge>{sentences(value).length}문장</Badge></div>
                <div className="space-y-1.5 text-sm leading-relaxed">{d.A.map((x, i) => <p key={i} className={x.c ? 'rounded bg-red-50 px-1.5 text-red-700 line-through decoration-red-300' : ''}>{x.t}</p>)}</div></div>
              <div className="rounded-2xl border border-brand/30 bg-brand-soft/30 p-4"><div className="mb-2 flex items-center gap-2 text-xs font-bold text-brand">이후 <Badge tone="blue">{sentences(draft).length}문장</Badge></div>
                <div className="space-y-1.5 text-sm leading-relaxed">{d.B.map((x, i) => <p key={i} className={x.c ? 'rounded bg-emerald-50 px-1.5 text-emerald-800' : ''}>{x.t}</p>)}</div></div>
            </div>
            <div className="mt-3 space-y-1 text-sm">
              {lost.length > 0 && <p className="text-amber-700">원문에 있던 수치가 사라졌습니다: {lost.join(', ')}</p>}
              {added.length > 0 && <p className="text-red-600">원문에 없는 수치가 생겼습니다: {added.join(', ')} — 근거가 없으면 지우세요.</p>}
              {lost.length === 0 && added.length === 0 && before.nums.length > 0 && <p className="text-emerald-700">수치는 원문과 같습니다.</p>}
              {after.tell.length > 0 && <p className="text-amber-700">아직 AI 티가 {after.tell.length}건 남았습니다: {after.tell.slice(0, 4).map((f) => `"${f.text}"`).join(', ')}</p>}
              {after.tell.length === 0 && <p className="text-emerald-700">규칙으로 잡히는 AI 티는 없습니다.</p>}
            </div>
            <div className="mt-4 flex gap-2">
              <Btn kind="primary" onClick={() => { onApply(draft.trim()); onClose() }}>이후 글로 적용</Btn>
              <Btn onClick={() => setDraft('')}>제안 지우기</Btn>
            </div>
          </>)}
          <p className="mt-3 text-xs text-sub">적용하면 입력칸이 바뀌지만 저장 버튼을 누르기 전까지는 저장되지 않습니다. 취소하면 원문이 그대로 남습니다.</p>
        </section>
      </div>
      {ask === 'rewrite' && <AskLLM title="재작성" prompt={rewritePrompt} onClose={() => setAsk('')} apply={{ label: '결과를 최종 제안 칸에 넣기', run: (out) => { setDraft(out.replace(/^```\w*\n?|```$/g, '').trim()); return '제안 칸에 넣었어요. 아래에서 비교하세요.' } }} />}
      {ask === 'review' && <AskLLM title="LLM 검수" prompt={reviewPrompt} onClose={() => setAsk('')} />}
    </Modal>
  )
}
