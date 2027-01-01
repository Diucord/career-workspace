import { useMemo, useState } from 'react'
import { DateInput } from '../components/DateInput'
import { Plus, Trash2, Check, AlertTriangle, Copy } from 'lucide-react'
import { PageHeader, Card, Btn, Badge, Empty, Tabs, inputCls, today, dday } from '../components/ui'
import { AskLLM } from '../components/AskLLM'
import { useCollection } from '../lib/store'
import type { Assignment, Company } from '../lib/types'

const STEPS = [
  ['안내문 해석', '요구사항·평가 기준을 내 말로 바꿔 정리', '내가 하고 싶은 말이 아니라 요구한 것에 답한다'],
  ['리서치', '공시·보도자료·직무 설명을 읽고 가능하면 현장 방문', '반드시 회사 상황과 연결한다'],
  ['구조 잡기', '문제 정의 → 원인 → 해결 방안 → 기대효과 (+ 리스크·보완책)', '넓고 얕게 말고 핵심 문제 하나를 뾰족하게'],
  ['제작', '분량 제한이 없다면 2~3장 안, 기존 포트폴리오와 디자인 일부 통일', '결과뿐 아니라 판단 과정이 보이게'],
  ['최종 점검·제출', '체크리스트로 확인, 파일명·양식·분량 맞추기', '규정 실수는 아쉬운 감점'],
  ['PT·면접 대비', '시간 맞춰 발표 → 녹화 → 꼬리질문 10개', '약점을 먼저 인정하고 대안 말하기'],
] as const

const CHECKS = [
  '안내문의 요구사항·평가 기준을 내 말로 다시 썼다',
  '첫 장(첫 줄)에 결론이 보인다',
  '핵심 문제가 하나로 좁혀져 있다',
  '문제 → 원인 → 해결 → 기대효과(+ 리스크·보완책)가 이어진다',
  '주장마다 근거(숫자·자료·사례)가 붙어 있다',
  "가정한 값은 '가정'이라고 표시했다",
  '회사 자료(공시·보도자료·채용 공고)를 읽고 그 회사 상황에 연결했다',
  '관찰한 사실과 내 해석을 구분해 적었다',
  '왜 이렇게 했는지(접근·가정·보완할 점)를 짧게 설명했다',
  '분량은 2~3장 이내이고, 장마다 메시지가 하나다',
  '포트폴리오와 디자인을 2가지 이상 맞췄다(포인트 컬러·폰트·아이콘·여백)',
  '파일명·양식·분량 등 제출 규정을 확인했다',
  '안내된 시간 그대로 발표해 보고 녹화해서 들어봤다',
  '꼬리질문 10개에 인정 → 이유 → 대안으로 답을 써봤다',
] as const

const TABS = ['진행·체크', '안내문 해석', '구조', '회사 자료', 'PT·꼬리질문'] as const
const uid = () => Math.random().toString(36).slice(2, 10)
const Lab = ({ children }: { children: React.ReactNode }) => <div className="mb-1.5 text-[13px] font-bold text-sub">{children}</div>

const blank = (): Omit<Assignment, 'id'> => ({
  company: '', title: '', dueAt: '', status: '진행 중', brief: '',
  rewrites: [{ id: uid(), phrase: '', myQ: '', todo: '' }], problem: '', cause: '', solution: '', effect: '', risk: '', why: '',
  facts: [{ id: uid(), fact: '', interp: '' }], checks: {}, qa: Array.from({ length: 10 }, () => ({ id: uid(), q: '', ack: '', reason: '', alt: '' })),
  ptMinutes: 10, notes: '', updatedAt: today(),
})

export default function AssignmentPage() {
  const col = useCollection<Assignment>('assignments')
  const companies = useCollection<Company>('companies').items
  const [sel, setSel] = useState<string | null>(null)
  const [tab, setTab] = useState<(typeof TABS)[number]>('진행·체크')
  const [ask, setAsk] = useState('')
  const a = col.items.find((x) => x.id === sel) ?? null

  const set = (patch: Partial<Assignment>) => a && col.update(a.id, { ...patch, updatedAt: today() })
  const issues = useMemo(() => {
    if (!a) return []
    const o: { level: 'warn' | 'info'; msg: string }[] = []
    const hasNum = /\d+\s*(%|원|명|건|배|억|만)/.test([a.problem, a.cause, a.solution, a.effect].join(' '))
    const assumed = /가정/.test([a.problem, a.cause, a.solution, a.effect, a.why].join(' '))
    const filled = [a.problem, a.cause, a.solution, a.effect].filter((x) => x.trim()).length
    if (filled > 0 && filled < 4) o.push({ level: 'warn', msg: '구조 4칸(문제·원인·해결·기대효과) 중 비어 있는 칸이 있습니다.' })
    if (a.problem.trim() && /[,및와과]/.test(a.problem) && a.problem.length > 80) o.push({ level: 'info', msg: '문제 정의가 길고 여러 개로 보입니다. 가장 핵심적인 문제 하나로 좁히세요.' })
    if (hasNum && !assumed) o.push({ level: 'info', msg: "구조에 숫자가 있는데 '가정'이라는 표시가 없습니다. 추정한 값이라면 가정이라고 쓰세요." })
    if (filled >= 4 && !a.risk.trim()) o.push({ level: 'info', msg: '리스크와 보완책이 없습니다. 한 줄이라도 쓰면 단단해집니다.' })
    if (filled >= 1 && !a.why.trim()) o.push({ level: 'info', msg: '"왜 이렇게 했는지" 설명이 없습니다. 접근 방식, 가정, 시간이 더 있다면 보완할 점을 적으세요. 면접에서 꼭 물어봅니다.' })
    const half = a.facts.filter((f) => (f.fact.trim() && !f.interp.trim()) || (!f.fact.trim() && f.interp.trim()))
    if (half.length) o.push({ level: 'warn', msg: '관찰한 사실과 내 해석이 짝이 맞지 않는 줄이 있습니다. 사실과 해석은 나눠서 함께 적으세요.' })
    if (a.brief.trim() && a.rewrites.every((r) => !r.myQ.trim())) o.push({ level: 'warn', msg: '안내문을 내 말로 바꾼 질문이 없습니다. 요구한 것에 답하려면 먼저 다시 써 보세요.' })
    const qa = a.qa.filter((x) => x.q.trim())
    if (qa.some((x) => !x.ack.trim() || !x.reason.trim() || !x.alt.trim())) o.push({ level: 'info', msg: '꼬리질문 중 인정·이유·대안이 비어 있는 답변이 있습니다.' })
    return o
  }, [a])

  const followPrompt = a ? `너는 ${a.company || '지원 회사'}의 현업 면접관이야. 아래 과제 결과물을 읽고, 발표 뒤 나올 법한 날카로운 꼬리질문 10개를 중요한 순서로 써줘. 각 질문 뒤에 왜 그 질문이 나오는지 한 줄로 덧붙여줘.

[과제] ${a.title}
[안내문]
${a.brief || '(미입력)'}

[내 구조]
- 문제 정의: ${a.problem || '(미입력)'}
- 원인: ${a.cause || '(미입력)'}
- 해결 방안: ${a.solution || '(미입력)'}
- 기대효과: ${a.effect || '(미입력)'}
- 리스크·보완책: ${a.risk || '(미입력)'}
- 왜 이렇게 했는지: ${a.why || '(미입력)'}

[지킬 것]
- 자료에 없는 사실이나 수치를 만들지 않는다.
- 합격 가능성을 말하지 않는다.` : ''

  return (
    <div>
      <PageHeader title="과제·PT 준비" desc="과제전형을 받은 날부터 발표까지 한 곳에서 관리합니다. 구조를 잡고, 회사 자료를 사실과 해석으로 나눠 적고, 제출 체크와 꼬리질문 답변을 준비합니다."
        actions={<Btn kind="primary" onClick={() => { const n = col.add(blank()); setSel(n.id); setTab('진행·체크') }}><Plus size={15} />과제 추가</Btn>} />
      <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        <div className="space-y-2">
          {col.items.length === 0 && <Empty>과제전형을 받으면 "과제 추가"로 시작하세요.</Empty>}
          {col.items.map((x) => {
            const d = dday(x.dueAt); const done = CHECKS.filter((_, i) => x.checks[i]).length
            return (
              <button key={x.id} onClick={() => setSel(x.id)} className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition ${x.id === sel ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand'}`}>
                <div className="flex items-center gap-2"><b className="truncate">{x.company || '회사 미입력'}</b>
                  {x.status === '제출 완료' ? <Badge tone="green">제출</Badge> : d !== null && <Badge tone={d <= 1 ? 'red' : d <= 3 ? 'amber' : 'gray'}>D-{d === 0 ? 'Day' : d}</Badge>}</div>
                <div className="mt-0.5 truncate text-sm text-sub">{x.title || '과제명 미입력'}</div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg"><div className="h-full bg-brand" style={{ width: `${(done / CHECKS.length) * 100}%` }} /></div>
                <div className="mt-1 text-xs text-sub">체크 {done}/{CHECKS.length}</div>
              </button>)
          })}
        </div>

        <div>
          {!a ? <Empty>왼쪽에서 과제를 선택하거나 새로 추가하세요.</Empty> : (
            <div className="space-y-5">
              <Card className="space-y-4">
                <div className="grid gap-3 md:grid-cols-[1fr_1fr_160px_140px]">
                  <div><Lab>회사</Lab><input className={inputCls} list="asg-co" value={a.company} onChange={(e) => set({ company: e.target.value })} />
                    <datalist id="asg-co">{companies.map((c) => <option key={c.id} value={c.name} />)}</datalist></div>
                  <div><Lab>과제명</Lab><input className={inputCls} value={a.title} onChange={(e) => set({ title: e.target.value })} /></div>
                  <div><Lab>제출 마감</Lab><DateInput value={a.dueAt} onChange={(x) => set({ dueAt: x })} /></div>
                  <div><Lab>상태</Lab><select className={inputCls} value={a.status} onChange={(e) => set({ status: e.target.value as Assignment['status'] })}><option>진행 중</option><option>제출 완료</option></select></div>
                </div>
                <div className="flex justify-end"><Btn kind="danger" onClick={() => { if (confirm('이 과제를 삭제할까요?')) { col.remove(a.id); setSel(null) } }}><Trash2 size={15} />삭제</Btn></div>
              </Card>

              <Tabs tabs={TABS} value={tab} onChange={setTab} />

              {tab === '진행·체크' && (<div className="space-y-5">
                <Card>
                  <h3 className="mb-3 text-[15px] font-bold">과제전형 6단계</h3>
                  <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-sub"><th className="py-2 pr-3">단계</th><th className="py-2 pr-3">무엇을 하나</th><th className="py-2">놓치기 쉬운 점</th></tr></thead>
                    <tbody>{STEPS.map(([s, w, p], i) => <tr key={s} className="border-t border-line align-top"><td className="py-2 pr-3 font-semibold">{i + 1}. {s}</td><td className="py-2 pr-3">{w}</td><td className="py-2 text-sub">{p}</td></tr>)}</tbody></table></div>
                </Card>
                <Card>
                  <h3 className="mb-3 text-[15px] font-bold">제출 전 체크리스트</h3>
                  <ul className="space-y-2">{CHECKS.map((c, i) => (
                    <li key={c}><label className="flex cursor-pointer items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={!!a.checks[i]} onChange={(e) => set({ checks: { ...a.checks, [i]: e.target.checked } })} />{c}</label></li>))}</ul>
                </Card>
                <Card>
                  <h3 className="mb-3 text-[15px] font-bold">자동 점검</h3>
                  {issues.length === 0 ? <p className="flex items-center gap-1.5 text-sm text-emerald-700"><Check size={16} />걸리는 곳이 없습니다. (내용의 질은 판단하지 않고 빈 곳과 쓰는 방식만 봅니다.)</p>
                    : <ul className="space-y-1.5 text-sm">{issues.map((i, k) => <li key={k} className={`flex items-start gap-1.5 ${i.level === 'warn' ? 'text-amber-700' : 'text-sub'}`}><AlertTriangle size={15} className="mt-0.5 shrink-0" />{i.msg}</li>)}</ul>}
                </Card>
              </div>)}

              {tab === '안내문 해석' && (
                <Card className="space-y-4">
                  <div><Lab>안내문 원문</Lab><textarea className={inputCls} rows={5} value={a.brief} onChange={(e) => set({ brief: e.target.value })} placeholder="과제 안내문을 붙여 넣으세요" /></div>
                  <div>
                    <Lab>안내문의 말 → 내 말로 바꾼 질문 → 과제에서 할 일</Lab>
                    <div className="space-y-2">{a.rewrites.map((r) => (
                      <div key={r.id} className="grid gap-2 md:grid-cols-3">
                        {(['phrase', 'myQ', 'todo'] as const).map((k, idx) => (
                          <input key={k} className={inputCls} value={r[k]} placeholder={['"시장 상황을 분석하시오"', '우리가 답해야 할 문제는 딱 뭘까?', '문제를 한 문장으로 좁히고 핵심 남기기'][idx]}
                            onChange={(e) => set({ rewrites: a.rewrites.map((x) => x.id === r.id ? { ...x, [k]: e.target.value } : x) })} />))}
                      </div>))}</div>
                    <Btn className="mt-2" onClick={() => set({ rewrites: [...a.rewrites, { id: uid(), phrase: '', myQ: '', todo: '' }] })}><Plus size={15} />줄 추가</Btn>
                  </div>
                  <p className="text-xs text-sub">예: "개선안을 제안하시오" → 무엇을, 어떻게, 왜 바꾸는가? / "효과를 검증하시오" → 성공인지 아닌지 어떻게 아는가? / "발표하시오" → 청중이 꼭 기억할 한 문장은?</p>
                </Card>)}

              {tab === '구조' && (
                <Card className="space-y-4">
                  <p className="text-sm text-sub">결론부터 쓰고, 넓게 훑지 말고 핵심 문제 하나를 깊게 풉니다. 근거(숫자·자료·사례)를 붙이고, 가정한 값은 '가정'이라고 표시하세요.</p>
                  {([['problem', '1. 문제 정의 (핵심 문제 하나)'], ['cause', '2. 원인'], ['solution', '3. 해결 방안'], ['effect', '4. 기대효과 + 확인 지표·검증 방법'], ['risk', '5. 리스크와 보완책'], ['why', '왜 이렇게 했는지 (접근 방식·가정·시간이 더 있다면 보완할 점)']] as const).map(([k, l]) => (
                    <div key={k}><Lab>{l}</Lab><textarea className={inputCls} rows={3} value={a[k]} onChange={(e) => set({ [k]: e.target.value } as Partial<Assignment>)} /></div>))}
                  <p className="text-xs text-sub">분량은 2~3장 안, 한 장에 메시지 하나. 제목만 훑어도 이야기가 이어지게 쓰세요.</p>
                </Card>)}

              {tab === '회사 자료' && (
                <Card className="space-y-4">
                  <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-sub"><th className="py-2 pr-3">자료</th><th className="py-2 pr-3">어디서 보나</th><th className="py-2">과제에서 쓰는 법</th></tr></thead><tbody>
                    {[['공시 자료(사업보고서 등)', '회사 홈페이지 투자정보, 전자공시(DART)', '사업 구조·매출 비중·최근 이슈, 문서 레이아웃 참고'], ['보도자료·뉴스룸', '회사 홈페이지 뉴스룸', '최근 행보·캠페인·키워드'], ['채용 공고의 직무 설명', '회사 채용 페이지', '평가받는 역량과 직무 용어'], ['공식 SNS·브랜드 채널', '인스타그램·유튜브 등', '실제 고객 반응과 톤앤매너']].map((r) => <tr key={r[0]} className="border-t border-line align-top"><td className="py-2 pr-3 font-semibold">{r[0]}</td><td className="py-2 pr-3">{r[1]}</td><td className="py-2 text-sub">{r[2]}</td></tr>)}</tbody></table></div>
                  <div>
                    <Lab>관찰한 사실 / 내 해석</Lab>
                    <div className="space-y-2">{a.facts.map((f) => (
                      <div key={f.id} className="grid gap-2 md:grid-cols-2">
                        <input className={inputCls} value={f.fact} placeholder="관찰한 사실 (언제·어디서·무엇을 봤는지)" onChange={(e) => set({ facts: a.facts.map((x) => x.id === f.id ? { ...x, fact: e.target.value } : x) })} />
                        <input className={inputCls} value={f.interp} placeholder="내 해석 (~일 수 있다)" onChange={(e) => set({ facts: a.facts.map((x) => x.id === f.id ? { ...x, interp: e.target.value } : x) })} />
                      </div>))}</div>
                    <Btn className="mt-2" onClick={() => set({ facts: [...a.facts, { id: uid(), fact: '', interp: '' }] })}><Plus size={15} />줄 추가</Btn>
                    <p className="mt-2 text-xs text-sub">사실과 해석을 섞어 쓰면 근거 없는 단정처럼 보입니다. 회사가 쓰는 단어와 문서 스타일을 참고하되 그대로 베끼지는 마세요.</p>
                  </div>
                </Card>)}

              {tab === 'PT·꼬리질문' && (
                <div className="space-y-5">
                  <Card className="space-y-3">
                    <h3 className="text-[15px] font-bold">PT 연습</h3>
                    <label className="flex items-center gap-2 text-sm">발표 시간 <input type="number" min={1} className={inputCls + ' !w-24'} value={a.ptMinutes} onChange={(e) => set({ ptMinutes: Number(e.target.value) })} />분</label>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-sub"><li>안내된 시간 그대로 발표하고, 시간이 짧으면 내용도 줄입니다.</li><li>녹음·녹화해서 말버릇, 속도, 추임새를 확인합니다.</li><li>지인에게 "왜 이렇게 했어요?", "이건 왜 빠졌어요?" 같은 공격적인 질문을 부탁합니다.</li><li>파일명·양식·분량 등 제출 규정은 정확히 지킵니다.</li></ul>
                  </Card>
                  <Card className="space-y-3">
                    <div className="flex items-center justify-between"><h3 className="text-[15px] font-bold">예상 꼬리질문 10개</h3>
                      <Btn onClick={() => setAsk(followPrompt)}>LLM으로 질문 뽑기</Btn></div>
                    <p className="text-sm text-sub">답변 공식: <b>인정 → 이유 → 대안</b>. "맞습니다, 그 부분은 부족했습니다(인정). 당시에는 ○○ 때문에 △△로 판단했고(이유), 이후 □□를 보완해 다시 검증할 계획입니다(대안)."</p>
                    <div className="space-y-3">{a.qa.map((x, i) => (
                      <div key={x.id} className="rounded-xl border border-line p-3">
                        <input className={inputCls + ' mb-2 font-semibold'} value={x.q} placeholder={`질문 ${i + 1}`} onChange={(e) => set({ qa: a.qa.map((y) => y.id === x.id ? { ...y, q: e.target.value } : y) })} />
                        <div className="grid gap-2 md:grid-cols-3">{([['ack', '인정'], ['reason', '이유'], ['alt', '대안']] as const).map(([k, l]) => (
                          <textarea key={k} className={inputCls} rows={2} placeholder={l} value={x[k]} onChange={(e) => set({ qa: a.qa.map((y) => y.id === x.id ? { ...y, [k]: e.target.value } : y) })} />))}</div>
                      </div>))}</div>
                    <Btn onClick={async () => { await navigator.clipboard.writeText(a.qa.filter((x) => x.q.trim()).map((x, i) => `Q${i + 1}. ${x.q}\n인정: ${x.ack}\n이유: ${x.reason}\n대안: ${x.alt}`).join('\n\n')) }}><Copy size={15} />질문·답변 복사</Btn>
                  </Card>
                </div>)}
            </div>)}
        </div>
      </div>
      {ask && <AskLLM title="예상 꼬리질문 뽑기" prompt={ask} onClose={() => setAsk('')} />}
    </div>
  )
}
