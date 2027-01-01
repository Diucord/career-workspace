import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader, Card, Badge, Btn, Empty, inputCls } from '../components/ui'
import { AskLLM } from '../components/AskLLM'
import { useCollection } from '../lib/store'
import { docText, fit, flags, metrics, order, questions, scores, type FitLevel } from '../lib/skills/docReview'
import { jobText } from '../lib/skills/jdAnalysis'
import type { Job, Project, Resume } from '../lib/types'

const TONE: Record<FitLevel, 'green' | 'blue' | 'amber' | 'red'> = { '매우 적합': 'green', 적합: 'blue', '부분 충족': 'amber', '증빙 보완': 'red' }

const REPORT_FORMAT = `[출력 형식] 아래 순서와 제목을 지켜 쓴다.
1. 종합 평가: "프로젝트 기술 경쟁력 ?/100", "경력기술서 완성도 ?/100", 항목별 점수표(Agent 아키텍처 설계, LLMOps·Observability, 평가, 백엔드·운영, 보안, 기술적 의사결정 설명, 정량 성과의 신뢰성, HR 가독성, 문서 구성·전달력). 맨 끝에 "제공된 자료를 바탕으로 한 주관적 기술 서류 평가이며 실제 채용 합격 확률이 아님"을 쓴다.
2. 지원 직무와의 적합성: 표(채용 요구사항 | 보유 경험 | 평가: 매우 적합/적합/부분 충족/증빙 보완). 표 아래에 가장 강한 경쟁력 한 문단, 요건(연차 등) 중 따로 검토할 것.
3. 현재 경력기술서의 문제점: 번호를 붙여 ① 항목 배치 순서(직무 우선순위와 맞는지, 추천 순서 표) ② 강조가 부족한 경험 ③ 성과 표현의 안전성(과장 위험, 더 정확한 문구 제안) ④ 공고가 명시한 요건이 문서에서 드러나는지 ⑤ 검증이 필요한 표현(표: 현재 표현 | 확인할 사항).
4. 주요 성과 5개 이하로 줄인 재작성안: 항목마다 제목 한 줄 + 설명 한두 문장. 담당 업무를 다시 나열한 항목은 합친다.
5. 경력기술서와 포트폴리오 분리 기준: 표(구분 | 경력기술서 | 포트폴리오)로 분량·내용 기준. 중복하지 않도록 무엇을 어디에 둘지.
6. 면접관이 물을 질문 10개.
최종 평가: 기술 면접 검토 대상인지, 서류가 가장 중요한 역량을 묻히게 하는지, 내세울 개발자 정체성 한 문장.`

export default function Review() {
  const resumes = useCollection<Resume>('resumes').items
  const projects = useCollection<Project>('projects').items
  const jobs = useCollection<Job>('jobs').items
  const [rid, setRid] = useState('')
  const [jobId, setJobId] = useState('')
  const [jd, setJd] = useState('')
  const [ask, setAsk] = useState(false)

  const r = resumes.find((x) => x.id === (rid || resumes[0]?.id))
  const chosen = useMemo(() => (r ? r.projectIds.map((id) => projects.find((p) => p.id === id)).filter((p): p is Project => !!p) : projects), [r, projects])
  const jdText = jd.trim() || (jobs.find((j) => j.id === jobId) ? jobText(jobs.find((j) => j.id === jobId)!) : '')
  const rows = useMemo(() => fit(chosen, jdText), [chosen, jdText])
  const ord = useMemo(() => order(chosen, jdText), [chosen, jdText])
  const fl = useMemo(() => flags(chosen), [chosen])
  const met = useMemo(() => metrics(chosen), [chosen])
  const sc = useMemo(() => scores(chosen, rows, fl, met), [chosen, rows, fl, met])
  const qs = useMemo(() => questions(chosen, jdText, fl), [chosen, jdText, fl])

  const prompt = `너는 아래 채용공고의 기술 면접관이다. 제출된 경력기술서를 평가해 줘.

[규칙]
- 제공된 자료에 없는 사실·수치는 만들지 않는다. 근거가 없으면 "근거 없음"이라고 쓴다.
- 수치를 평가할 때는 표본·기준·집계 단위가 함께 적혔는지 본다. 표본이 다른 수치를 직접 비교해 개선이라 하지 않는다.
- 점수는 문서 평가이며 합격 확률이 아니다.

${REPORT_FORMAT}

[채용공고]
${jdText || '(공고 없음: 일반적인 AI Agent·LLMOps 엔지니어 직무를 기준으로)'}

[경력기술서 자료]
${chosen.map((p, i) => `### ${i + 1}. ${p.name} ${p.subtitle ?? ''}\n기간: ${p.start}~${p.end} / 소속·발주: ${p.client ?? p.company}\n${docText(p)}`).join('\n\n')}

[규칙 검사에서 나온 확인 필요 표현]
${fl.slice(0, 15).map((f) => `- ${f.text} → ${f.why}`).join('\n') || '(없음)'}`

  return (
    <div>
      <PageHeader title="HR 서류 평가·첨삭" desc="경력기술서를 공고 기준으로 점검합니다. 규칙 검사는 브라우저 안에서만 돌고, 면접관 리포트는 동의 후에만 외부 LLM으로 보냅니다." />
      {chosen.length === 0 ? <Empty>평가할 프로젝트가 없습니다.<br /><Link to="/career" className="mt-3 inline-block font-semibold text-brand">커리어 마스터에서 입력하기 →</Link></Empty> : (
        <div className="space-y-6">
          <Card className="grid gap-4 md:grid-cols-2">
            <div><div className="mb-1.5 text-[13px] font-bold text-sub">평가할 이력서·경력기술서</div>
              <select className={inputCls} value={r?.id ?? ''} onChange={(e) => setRid(e.target.value)}>
                {resumes.length === 0 && <option value="">전체 프로젝트</option>}
                {resumes.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
              <p className="mt-1 text-xs text-sub">프로젝트 {chosen.length}개 · {met.reduce((a, x) => a + x.chars, 0).toLocaleString()}자</p></div>
            <div><div className="mb-1.5 text-[13px] font-bold text-sub">지원할 공고</div>
              <select className={inputCls} value={jobId} onChange={(e) => { setJobId(e.target.value); setJd('') }}>
                <option value="">직접 붙여넣기</option>
                {jobs.map((j) => <option key={j.id} value={j.id}>{j.company} · {j.title}</option>)}</select></div>
            <div className="md:col-span-2"><textarea className={inputCls} rows={5} placeholder="공고의 주요 업무·자격 요건·우대사항을 붙여 넣으세요. 줄 단위로 요구사항을 나눕니다." value={jd} onChange={(e) => setJd(e.target.value)} /></div>
          </Card>

          <Card>
            <h3 className="mb-1 font-bold">1. 종합 (모의)</h3>
            <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">문서가 공고에 맞게 정리됐는지를 규칙으로 센 값입니다. 프로젝트 자체의 기술 수준이나 합격 확률을 뜻하지 않습니다.</p>
            <div className="mb-3 flex items-end gap-3"><div className="text-4xl font-extrabold text-brand">{sc.total}</div><div className="pb-1 text-sm text-sub">/ 100 문서 완성도</div></div>
            <div className="space-y-2">{sc.items.map((x) => (
              <div key={x.t}><div className="mb-1 flex justify-between text-sm"><b>{x.t}</b><span className="text-sub">{x.s} · {x.note}</span></div>
                <div className="h-2 rounded-full bg-bg"><div className="h-2 rounded-full bg-brand" style={{ width: `${x.s}%` }} /></div></div>))}</div>
          </Card>

          <Card>
            <h3 className="mb-2 font-bold">2. 공고 요구사항과의 적합성</h3>
            {rows.length === 0 ? <p className="text-sm text-sub">공고를 입력하면 요구사항별로 경력기술서의 근거를 찾아 줍니다.</p> : (
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-xs text-sub"><th className="py-2 pr-3">요구사항</th><th className="pr-3">근거 프로젝트</th><th>평가</th></tr></thead>
                <tbody>{rows.map((x, i) => (
                  <tr key={i} className="border-b border-line/60 align-top"><td className="py-2 pr-3">{x.req}</td>
                    <td className="pr-3 text-sub">{x.project || '—'}{x.words.length > 0 && <div className="text-xs">일치: {x.words.slice(0, 5).join(', ')}</div>}</td>
                    <td><Badge tone={TONE[x.level]}>{x.level}</Badge></td></tr>))}</tbody></table></div>)}
            <p className="mt-2 text-xs text-sub">단어가 겹치는 정도로 센 값입니다. "증빙 보완"은 경험이 없다는 뜻이 아니라 문서에 근거가 드러나지 않는다는 뜻입니다.</p>
          </Card>

          <Card>
            <h3 className="mb-2 font-bold">3. 문서의 문제점</h3>
            <div className="space-y-4 text-sm">
              <div><div className="mb-1 font-semibold">① 공고 핵심어가 문서 어디에 나오나</div>
                {ord.rows.length === 0 ? <p className="text-sub">공고에서 2번 이상 반복된 단어가 없습니다.</p> : (
                  <ul className="space-y-1">{ord.rows.map((x) => (
                    <li key={x.word} className="flex flex-wrap items-center gap-2"><b>{x.word}</b><span className="text-xs text-sub">공고 {x.n}회</span>
                      {x.pos === 0 ? <Badge tone="red">기여 항목(①②…)에 없음</Badge> : <><Badge tone={x.pos > x.total / 2 ? 'amber' : 'green'}>{x.pos}/{x.total}번째 항목</Badge><span className="text-xs text-sub">{x.title.slice(0, 40)}</span></>}</li>))}</ul>)}
                <p className="mt-1 text-xs text-sub">공고가 자주 말한 단어가 뒤쪽 항목에서 처음 나오면 앞으로 옮기거나 제목에 넣는 것을 검토하세요.</p></div>
              <div><div className="mb-1 font-semibold">② 분량·성과 개수</div>
                <ul className="space-y-1">{met.map((x) => (
                  <li key={x.name}>{x.name}: 핵심 성과 {x.keyResults}개{x.keyResults > 5 && <Badge tone="amber">5개 이하 권장</Badge>} · {x.chars.toLocaleString()}자{x.chars > 6000 && <Badge tone="amber">포트폴리오로 분리 검토</Badge>} · 큰 항목 {x.groups}개 · 수치 {x.nums}개</li>))}</ul></div>
              <div><div className="mb-1 font-semibold">③ 검증이 필요한 표현 ({fl.length})</div>
                {fl.length === 0 ? <p className="text-sub">걸리는 표현이 없습니다.</p> : (
                  <div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-line text-left text-xs text-sub"><th className="py-1.5 pr-3">현재 표현</th><th>확인할 사항</th></tr></thead>
                    <tbody>{fl.map((f, i) => <tr key={i} className="border-b border-line/60 align-top"><td className="py-1.5 pr-3">{f.text}<div className="text-xs text-sub">{f.project}</div></td><td className="text-sub">{f.why}</td></tr>)}</tbody></table></div>)}</div>
            </div>
          </Card>

          <Card>
            <h3 className="mb-2 font-bold">4. 면접관이 물을 만한 질문 (규칙 기반 초안)</h3>
            <ol className="list-decimal space-y-1 pl-5 text-sm">{qs.map((x, i) => <li key={i}>{x}</li>)}</ol>
          </Card>

          <Card>
            <h3 className="mb-1 font-bold">5. 면접관 리포트 (LLM)</h3>
            <p className="mb-3 text-sm text-sub">종합 점수표, 직무 적합성 표, 문제점, 주요 성과 5개 재작성안, 경력기술서·포트폴리오 분리 기준, 면접 질문 10개, 최종 평가를 한 번에 씁니다. 전송 전에 내용을 확인하고 동의해야 합니다.</p>
            <Btn kind="primary" onClick={() => setAsk(true)}>면접관 리포트 만들기</Btn>
          </Card>
        </div>)}
      {ask && <AskLLM title="면접관 리포트" prompt={prompt} onClose={() => setAsk(false)} />}
    </div>
  )
}
