import { useState } from 'react'
import { PageHeader, Card, Badge, Btn, Empty, Modal, inputCls, Tabs } from '../components/ui'
import { StructureReport } from '../components/StructureReport'
import { fillPrompt } from '../lib/skills/prompts'
import type { Company, Job, Project } from '../lib/types'
import { checkOneLine } from '../lib/skills/oneLine'
import { FirstSentenceReport } from '../components/FirstSentenceReport'
import { AiTellReport } from '../components/AiTellReport'
import { AskLLM } from '../components/AskLLM'
import { useCollection } from '../lib/store'
import type { SkillDef } from '../lib/skills/registry'

const FILTERS = ['전체', '사용 가능', '규칙 기반', 'LLM 필요'] as const
const TEMPLATE_KEYS = ['resume_generator', 'company_strategy', 'interviewer_review']
const bump = (v: string) => { const p = v.split('.').map(Number); p[2] = (p[2] || 0) + 1; return p.join('.') }

export default function Skills() {
  const { items, update } = useCollection<SkillDef>('skills')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('전체')
  const [sel, setSel] = useState<SkillDef | null>(null)
  const [sample, setSample] = useState('')
  const jobs = useCollection<Job>('jobs').items
  const companies = useCollection<Company>('companies').items
  const projects = useCollection<Project>('projects').items
  const [jobId, setJobId] = useState('')
  const [includePrivate, setIncludePrivate] = useState(false)
  const [copied, setCopied] = useState(false)
  const [ask, setAsk] = useState('')

  const list = items.filter((s) => filter === '전체' ? true : filter === '사용 가능' ? s.implemented
    : filter === '규칙 기반' ? s.kind === 'rule' : s.kind === 'llm')
  const cur = sel ? items.find((s) => s.id === sel.id)! : null

  return (
    <div>
      <PageHeader title="스킬 관리" desc="분석·검수 기능을 모듈 단위로 관리합니다. 규칙 기반은 바로 실행되고, 프롬프트형 스킬은 환경 설정에 내 API 키를 넣으면 앱에서 바로 실행됩니다." />
      <Tabs tabs={FILTERS} value={filter} onChange={setFilter} />
      {list.length === 0 ? <Empty>해당하는 스킬이 없습니다.</Empty> : (
        <div className="grid gap-5 md:grid-cols-2">
          {list.map((s) => (
            <Card key={s.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><b>{s.name}</b>
                    <Badge tone={s.kind === 'rule' ? 'green' : 'blue'}>{s.kind === 'rule' ? '규칙 기반' : 'LLM'}</Badge>
                    {!s.implemented && <Badge tone="amber">미구현</Badge>}</div>
                  <div className="mt-0.5 text-xs text-sub">{s.key} · v{s.version}</div>
                  <p className="mt-2 text-sm text-sub">{s.description}</p>
                </div>
                <label className="flex shrink-0 items-center gap-1 text-xs text-sub">
                  <input type="checkbox" checked={s.enabled} disabled={!s.implemented} onChange={(e) => update(s.id, { enabled: e.target.checked })} />활성
                </label>
              </div>
              <div className="mt-3 flex gap-2"><Btn onClick={() => setSel(s)}>{s.implemented ? '실행 · 설정' : TEMPLATE_KEYS.includes(s.key) ? '프롬프트' : '설정'}</Btn></div>
            </Card>
          ))}
        </div>
      )}
      {ask && <AskLLM title={`${cur?.name ?? ''} 실행`} prompt={ask} onClose={() => setAsk('')} />}
      {cur && (
        <Modal title={cur.name} onClose={() => setSel(null)}>
          <div className="space-y-4">
            <label className="block text-sm"><span className="mb-1 block font-medium text-sub">설명</span>
              <textarea className={inputCls} rows={2} value={cur.description} onChange={(e) => update(cur.id, { description: e.target.value })} /></label>
            {(cur.kind === 'llm' || TEMPLATE_KEYS.includes(cur.key)) && (
              <label className="block text-sm"><span className="mb-1 block font-medium text-sub">프롬프트 템플릿 ({'{{JD}} {{TALENT}} {{EXPERIENCES}}'} 자리에 데이터가 채워집니다)</span>
                <textarea className={inputCls} rows={cur.prompt.length > 300 ? 12 : 5} value={cur.prompt} onChange={(e) => update(cur.id, { prompt: e.target.value })} /></label>)}
            <div className="flex items-center gap-2 text-sm text-sub">버전 v{cur.version}
              <Btn onClick={() => update(cur.id, { version: bump(cur.version) })}>패치 버전 올리기</Btn></div>
            {TEMPLATE_KEYS.includes(cur.key) && (() => {
              const job = jobs.find((j) => j.id === jobId)
              const filled = fillPrompt(cur.prompt, { job, company: companies.find((c) => c.name === job?.company), projects, includePrivate })
              return (
                <div className="space-y-3 rounded-2xl bg-bg p-4">
                  <div className="text-sm font-semibold">채워서 복사</div>
                  <select className={inputCls} value={jobId} onChange={(e) => setJobId(e.target.value)}>
                    <option value="">지원 공고 선택</option>{jobs.map((j) => <option key={j.id} value={j.id}>{j.company} · {j.title}</option>)}
                  </select>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includePrivate} onChange={(e) => setIncludePrivate(e.target.checked)} />비공개 프로젝트도 포함</label>
                  <p className="text-xs text-amber-700">복사한 내용을 외부 AI 서비스에 붙여 넣으면 해당 서비스로 전송됩니다. 회사 내부 수치·고객사명은 '00'으로 가린 뒤 사용하세요. 이 앱은 직접 전송하지 않습니다.</p>
                  <textarea readOnly className={inputCls + ' font-mono text-xs'} rows={8} value={filled} />
                  <Btn kind="primary" disabled={!job} onClick={async () => { await navigator.clipboard.writeText(filled); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{copied ? '복사됨' : '프롬프트 복사'}</Btn>
                  <Btn className="ml-2" disabled={!job} onClick={() => setAsk(filled)}>LLM에게 바로 묻기</Btn>
                </div>)
            })()}
            {cur.key === 'resume_structure_checker' && <StructureReport />}
            {cur.key === 'first_sentence_checker' && (
              <div>
                <div className="mb-1 text-sm font-medium text-sub">테스트 실행</div>
                <textarea className={inputCls} rows={4} placeholder="자소서 답변을 붙여 넣으세요. 소제목은 맨 앞에 [소제목]" value={sample} onChange={(e) => setSample(e.target.value)} />
                <div className="mt-3"><FirstSentenceReport answer={sample} /></div>
              </div>)}
            {cur.key === 'assignment_coach' && <p className="rounded-lg bg-bg p-3 text-sm text-sub">준비 &gt; <a className="font-semibold text-brand" href="#/assignment">과제·PT 준비</a> 화면에서 사용합니다.</p>}
            {cur.key === 'one_line_checker' && (
              <div>
                <div className="mb-1 text-sm font-medium text-sub">테스트 실행</div>
                <textarea className={inputCls} rows={3} placeholder="프로젝트 한 줄을 붙여 넣으세요" value={sample} onChange={(e) => setSample(e.target.value)} />
                {sample.trim() && (() => { const is = checkOneLine(sample); return is.length === 0 ? <p className="mt-3 text-sm text-emerald-700">걸리는 곳이 없습니다.</p>
                  : <ul className="mt-3 space-y-1 text-sm text-amber-700">{is.map((i) => <li key={i.message}>· {i.message}</li>)}</ul> })()}
              </div>)}
            {cur.key === 'ai_tell_checker' ? (
              <div>
                <div className="mb-1 text-sm font-medium text-sub">테스트 실행</div>
                <textarea className={inputCls} rows={6} placeholder="검사할 자기소개서·포트폴리오 문장을 붙여 넣으세요" value={sample} onChange={(e) => setSample(e.target.value)} />
                <div className="mt-3"><AiTellReport text={sample} /></div>
              </div>
            ) : !cur.implemented && !TEMPLATE_KEYS.includes(cur.key) && <p className="rounded-lg bg-bg p-3 text-sm text-sub">아직 실행 코드가 없습니다.</p>}
          </div>
        </Modal>
      )}
    </div>
  )
}
