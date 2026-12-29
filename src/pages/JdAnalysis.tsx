import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Plus, Trash2, Wand2 } from 'lucide-react'
import { PageHeader, Card, Badge, Btn, Empty, inputCls, today } from '../components/ui'
import { useCollection } from '../lib/store'
import { evidenceCandidates, firstLineDraft, repeatedWords, rowsFromJob } from '../lib/skills/jdAnalysis'
import type { Job, JdAnalysis as JdA, JdLevel, JdRow, Project } from '../lib/types'

const LEVELS: JdLevel[] = ['상', '중', '하']
const tone = (l: JdLevel) => (l === '상' ? 'green' : l === '중' ? 'amber' : l === '하' ? 'red' : 'gray')
const newId = () => Math.random().toString(36).slice(2, 10)

export default function JdAnalysis() {
  const { jobId } = useParams()
  const jobs = useCollection<Job>('jobs').items
  const as = useCollection<JdA>('jdAnalyses')
  const projects = useCollection<Project>('projects').items
  const job = jobs.find((j) => j.id === jobId)
  const an = as.items.find((a) => a.jobId === jobId)

  if (!jobId) return <Picker jobs={jobs} analyses={as.items} />
  if (!job) return <div><PageHeader title="JD 분석" /><Empty>공고를 찾을 수 없습니다. <Link className="font-semibold text-brand" to="/jd">공고 목록으로</Link></Empty></div>

  const rows = an?.rows ?? []
  const words = repeatedWords(job)
  const save = (patch: Partial<JdA>) => {
    if (an) as.update(an.id, { ...patch, updatedAt: today() })
    else as.add({ jobId: job.id, rows: [], firstLine: '', updatedAt: today(), ...patch })
  }
  const setRows = (r: JdRow[]) => save({ rows: r })
  const patchRow = (id: string, p: Partial<JdRow>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const draft = firstLineDraft(rows, words)
  const count = (l: JdLevel) => rows.filter((r) => r.level === l).length

  return (
    <div>
      <PageHeader title={`JD 분석 · ${job.company}`} desc={job.title}
        actions={<Link to="/jd"><Btn>공고 선택</Btn></Link>} />

      <Card className="mb-6">
        <div className="mb-1 text-[15px] font-bold">JD에 반복해서 나오는 단어</div>
        <p className="mb-3 text-sm text-sub">같은 단어가 여러 번 나오면 그 팀이 가장 필요로 하는 것입니다. 이력서 첫 줄은 이 단어로 쓰세요.</p>
        {words.length === 0 ? <p className="text-sm text-sub">공고에 주요 업무·자격 요건·우대사항이 입력돼 있지 않거나 반복 단어가 없습니다. 채용 공고에서 내용을 보완하세요.</p>
          : <div className="flex flex-wrap gap-2">{words.map((w) => <Badge key={w.word} tone={w.n >= 3 ? 'blue' : 'gray'}>{w.word} · {w.n}</Badge>)}</div>}
      </Card>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-sub">
          매칭도 <Badge tone="green">상 {count('상')}</Badge><Badge tone="amber">중 {count('중')}</Badge><Badge tone="red">하 {count('하')}</Badge>
        </div>
        <div className="flex gap-2">
          <Btn onClick={() => { if (rows.length === 0 || confirm('공고에서 가져온 요구사항 줄을 아래에 추가할까요?')) setRows([...rows, ...rowsFromJob(job).map((r) => ({ ...r, id: newId() }))]) }}><Wand2 size={15} />공고에서 요구사항 가져오기</Btn>
          <Btn kind="primary" onClick={() => setRows([...rows, { id: newId(), upper: '', lower: '', req: '', skill: '', evidence: '', level: '' }])}><Plus size={15} />줄 추가</Btn>
        </div>
      </div>

      {rows.length === 0 ? <Empty>아직 분석한 줄이 없어요. "공고에서 요구사항 가져오기"로 시작하거나 직접 줄을 추가하세요.</Empty> : (
        <div className="space-y-4">
          {rows.map((r) => {
            const cands = r.evidence ? [] : evidenceCandidates(r.req, projects)
            return (
              <Card key={r.id} className="!p-5">
                <div className="grid gap-3 md:grid-cols-4">
                  <Field label="상위 조건"><input className={inputCls} value={r.upper} onChange={(e) => patchRow(r.id, { upper: e.target.value })} placeholder="예: 주요 업무" /></Field>
                  <Field label="하위 조건"><input className={inputCls} value={r.lower} onChange={(e) => patchRow(r.id, { lower: e.target.value })} placeholder="예: LLM 서비스 운영" /></Field>
                  <Field label="필요 역량 (번역)"><input className={inputCls} value={r.skill} onChange={(e) => patchRow(r.id, { skill: e.target.value })} placeholder="JD 문장을 내 말로" /></Field>
                  <Field label="매칭도">
                    <div className="flex gap-1.5">{LEVELS.map((l) => (
                      <button key={l} type="button" onClick={() => patchRow(r.id, { level: r.level === l ? '' : l })}
                        className={`flex-1 cursor-pointer rounded-xl py-3 text-sm font-bold transition-colors ${r.level === l ? (l === '상' ? 'bg-emerald-500 text-white' : l === '중' ? 'bg-amber-400 text-white' : 'bg-red-500 text-white') : 'bg-bg text-sub hover:bg-[#eceef2]'}`}>{l}</button>))}</div>
                  </Field>
                  <Field label="JD 요구사항 (원문)" wide><textarea className={inputCls} rows={2} value={r.req} onChange={(e) => patchRow(r.id, { req: e.target.value })} /></Field>
                  <Field label="매칭 근거 (내 경험)" wide>
                    <textarea className={inputCls} rows={2} value={r.evidence} onChange={(e) => patchRow(r.id, { evidence: e.target.value })} placeholder="실제로 한 일만 적으세요. 없으면 비워 두고 '하'로 표시" />
                    {cands.length > 0 && <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-sub">내 경험 후보
                      {cands.map(({ p, words: w }) => <button key={p.id} type="button" title={`겹치는 단어: ${w.join(', ')}`} className="cursor-pointer rounded-full bg-brand-soft px-2.5 py-1 font-semibold text-brand-dark hover:bg-[#dfe7ff]" onClick={() => patchRow(r.id, { evidence: p.name })}>{p.name}</button>)}</div>}
                  </Field>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-sub">
                  <span>{r.level === '상' ? '이력서 맨 위에 올릴 내용' : r.level === '하' ? '채우지 못한 곳: 빼지 말고 어떻게 메울지 전략을 적으세요' : r.level === '중' ? '표현을 JD 단어에 맞춰 보강' : '매칭도를 골라 주세요'}
                    {r.level && <Badge tone={tone(r.level)}>{r.level}</Badge>}</span>
                  <Btn kind="danger" aria-label="줄 삭제" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}><Trash2 size={14} /></Btn>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Card className="mt-8">
        <div className="mb-1 text-[15px] font-bold">이력서 첫 줄</div>
        <p className="mb-3 text-sm text-sub">JD가 원하는 것과 내 경험이 겹치는 곳이 첫 줄입니다. "상" 줄의 필요 역량과 근거로 초안을 만들어 드려요. 초안은 문장 틀이니 JD 단어로 직접 고쳐 쓰세요.</p>
        {draft && <div className="mb-3 rounded-xl bg-bg p-4 text-sm"><span className="mr-2 font-semibold text-sub">초안</span>{draft}
          <Btn className="ml-3 !py-1.5" onClick={() => save({ firstLine: draft })}>이 초안으로 시작</Btn></div>}
        <textarea className={inputCls} rows={2} value={an?.firstLine ?? ''} onChange={(e) => save({ firstLine: e.target.value })} placeholder="예: 내가 쓴 첫 줄" />
      </Card>
    </div>
  )
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={`block text-sm ${wide ? 'md:col-span-2' : ''}`}><span className="mb-1.5 block text-[13px] font-semibold text-sub">{label}</span>{children}</label>
}

function Picker({ jobs, analyses }: { jobs: Job[]; analyses: JdA[] }) {
  const list = useMemo(() => [...jobs].sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999')), [jobs])
  return (
    <div>
      <PageHeader title="JD 분석" desc="공고를 뜯어 읽고 내 경험과 매칭해, 이력서 첫 줄에 올릴 것과 보완할 것을 정리합니다." />
      {list.length === 0 ? <Empty>분석할 공고가 없습니다. <Link className="font-semibold text-brand" to="/jobs">채용 공고</Link>에서 공고를 먼저 등록하세요.</Empty> : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((j) => {
            const a = analyses.find((x) => x.jobId === j.id)
            return (
              <Link key={j.id} to={`/jd/${j.id}`} className="block rounded-2xl border border-line bg-white p-6 transition hover:border-brand">
                <div className="text-sm text-sub">{j.company}</div>
                <div className="mt-0.5 font-semibold">{j.title}</div>
                <div className="mt-3">{a ? <Badge tone="blue">분석 {a.rows.length}줄 · {a.updatedAt}</Badge> : <Badge>분석 전</Badge>}</div>
              </Link>)
          })}
        </div>)}
    </div>
  )
}
