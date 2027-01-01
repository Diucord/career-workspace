import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Star, ExternalLink, Send } from 'lucide-react'
import { PageHeader, Tabs, Card, Badge, Btn, CompanyThumb, Empty, Modal, FormModal, dday, today, searchCls } from '../components/ui'
import { EntityForm, type FieldSpec } from '../components/EntityForm'
import { useCollection } from '../lib/store'
import { techMatch } from '../lib/match'
import { parseJobText } from '../lib/skills/jobParser'
import type { Application, Company, Job, Project } from '../lib/types'

const TABS = ['전체', '신규', '미지원', '관심 공고', '지원 예정', '지원 완료', '마감 임박', '마감 공고', '상시채용'] as const

const fields: FieldSpec[] = [
  { key: 'company', label: '기업명', required: true }, { key: 'title', label: '공고명', required: true, wide: true },
  { key: 'url', label: '공고 원문 URL', type: 'url' },
  { key: 'postedAt', label: '게시일', type: 'date' }, { key: 'deadline', label: '마감일', type: 'date' },
  { key: 'alwaysOpen', label: '상시채용', type: 'checkbox' },
  { key: 'experience', label: '경력 요건', placeholder: '예: 3년 이상' }, { key: 'location', label: '근무 지역' },
  { key: 'employType', label: '고용 형태', type: 'select', options: ['정규직', '계약직', '인턴', '파견'] },
  { key: 'techStack', label: '요구 기술 스택', type: 'tags' },
  { key: 'duties', label: '주요 업무', type: 'textarea' },
  { key: 'required', label: '자격 요건 (필수)', type: 'textarea' },
  { key: 'preferred', label: '우대사항', type: 'textarea' },
  { key: 'stages', label: '전형 절차·제출 서류', type: 'textarea', rows: 2 },
  { key: 'checkedAt', label: '마지막 확인일', type: 'date' },
  { key: 'notes', label: '메모', type: 'textarea', rows: 2 },
]
const blank: Omit<Job, 'id'> = {
  company: '', title: '', url: '', postedAt: today(), deadline: '', alwaysOpen: false, experience: '', location: '',
  employType: '', duties: '', required: '', preferred: '', techStack: [], stages: '', saved: false, excluded: false,
  checkedAt: today(), notes: '',
}

export default function Jobs() {
  const jobs = useCollection<Job>('jobs')
  const apps = useCollection<Application>('applications')
  const companies = useCollection<Company>('companies')
  const { items: projects } = useCollection<Project>('projects')
  const [tab, setTab] = useState<(typeof TABS)[number]>('전체')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Job | 'new' | null>(null)
  const [paste, setPaste] = useState<string | null>(null)
  const [draft, setDraft] = useState<Omit<Job, 'id'>>(blank)

  const appOf = (j: Job) => apps.items.find((a) => a.jobId === j.id)
  const closed = (j: Job) => !j.alwaysOpen && !!j.deadline && (dday(j.deadline) ?? 1) < 0

  const list = useMemo(() => jobs.items.filter((j) => {
    const a = apps.items.find((x) => x.jobId === j.id)
    const d = dday(j.deadline)
    const isClosed = !j.alwaysOpen && d !== null && d < 0
    const text = `${j.company} ${j.title} ${j.techStack.join(' ')}`.toLowerCase()
    if (q && !text.includes(q.toLowerCase())) return false
    switch (tab) {
      case '신규': return (Date.now() - new Date(j.postedAt || 0).getTime()) / 86400000 <= 7
      case '미지원': return !a && !isClosed
      case '관심 공고': return j.saved
      case '지원 예정': return !!a && ['지원 검토', '서류 준비 중', '지원 예정'].includes(a.stage)
      case '지원 완료': return !!a && !['지원 검토', '서류 준비 중', '지원 예정'].includes(a.stage)
      case '마감 임박': return !j.alwaysOpen && d !== null && d >= 0 && d <= 7
      case '마감 공고': return isClosed
      case '상시채용': return j.alwaysOpen
      default: return true
    }
  }).sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999')), [jobs.items, apps.items, tab, q])

  function save(v: Record<string, unknown>) {
    const job = v as unknown as Job
    // 기업이 회사 마스터에 없으면 자동 등록 (기존 기업은 덮어쓰지 않음)
    if (!companies.items.some((c) => c.name === job.company)) {
      companies.add({ name: job.company, homepage: '', careersUrl: '', industry: '', size: '', location: '', roles: '', interest: '', priority: '', talent: '', strategy: '', sourceUrl: job.url, checkedAt: job.checkedAt, notes: '' })
    }
    if (editing === 'new') jobs.add(job); else if (editing) jobs.update(editing.id, job)
    setEditing(null)
  }
  function startApplication(j: Job) {
    apps.add({ jobId: j.id, company: j.company, title: j.title, stage: '지원 검토', appliedAt: '', nextDate: '', nextNote: '', notes: '', history: [{ stage: '지원 검토', at: today() }] })
  }

  return (
    <div>
      <PageHeader title="채용 공고" desc="공고를 직접 등록하거나, 원티드·사람인 등에서 확인한 공고를 옮겨 적습니다. 자동 수집은 배치 단계에서 연결됩니다."
        actions={<><Btn onClick={() => setPaste('')}>공고 붙여넣기</Btn><Btn kind="primary" onClick={() => { setDraft(blank); setEditing('new') }}><Plus size={16} />공고 등록</Btn></>} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="기업명·공고명·기술 검색"
        className={searchCls + ' mb-5'} />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {list.length === 0 ? <Empty>{jobs.items.length ? '조건에 맞는 공고가 없습니다.' : '등록된 공고가 없습니다. "공고 등록"으로 시작하세요.'}</Empty> : (
        <div className="space-y-4">
          {list.map((j) => {
            const a = appOf(j); const d = dday(j.deadline); const m = techMatch(j, projects)
            return (
              <Card key={j.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <CompanyThumb name={j.company} size={48} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{j.company}</span>
                      {a ? <Badge tone="green">{a.stage}</Badge> : <Badge>미지원</Badge>}
                      {j.alwaysOpen ? <Badge tone="blue">상시</Badge> : closed(j) ? <Badge tone="red">마감</Badge>
                        : d !== null && <Badge tone={d <= 3 ? 'red' : d <= 7 ? 'amber' : 'gray'}>D-{d === 0 ? 'Day' : d}</Badge>}
                    </div>
                    <div className="mt-0.5 text-[17px] font-bold">{j.title}</div>
                    <div className="text-xs text-sub">{[j.experience, j.location, j.employType, j.deadline && `마감 ${j.deadline}`].filter(Boolean).join(' · ')}</div>
                    {j.techStack.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {j.techStack.map((t) => <Badge key={t} tone={m.matched.includes(t) ? 'blue' : 'gray'}>{t}</Badge>)}
                      </div>
                    )}
                    {m.score !== null && projects.length > 0 && (
                      <div className="mt-2 text-xs text-sub">기술 일치율 <b className="text-ink">{m.score}%</b> ({m.matched.length}/{j.techStack.length}) — 규칙 기반 참고치이며 합격 가능성이 아닙니다.</div>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {j.url && <a href={j.url} target="_blank" rel="noreferrer"><Btn aria-label="원문"><ExternalLink size={14} /></Btn></a>}
                    <Btn aria-label="관심" onClick={() => jobs.update(j.id, { saved: !j.saved })}><Star size={14} className={j.saved ? 'fill-amber-400 text-amber-400' : ''} /></Btn>
                    <Link to={`/jd/${j.id}`}><Btn>JD 분석</Btn></Link>
                    {!a && <Btn onClick={() => startApplication(j)}><Send size={14} />지원 관리</Btn>}
                    {a && <Link to="/applications"><Btn>지원 현황</Btn></Link>}
                    <Btn aria-label="수정" onClick={() => setEditing(j)}><Pencil size={14} /></Btn>
                    <Btn kind="danger" aria-label="삭제" onClick={() => { if (confirm('공고를 삭제할까요? 연결된 지원 건은 유지됩니다.')) jobs.remove(j.id) }}><Trash2 size={14} /></Btn>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
      {paste !== null && (
        <Modal title="공고 붙여넣기" onClose={() => setPaste(null)}>
          <p className="mb-3 text-sm text-sub">원티드·사람인·기업 채용 페이지에서 공고 본문을 복사해 붙여 넣으세요. 주요 업무, 자격 요건, 우대사항, 기술 스택, 마감일을 규칙으로 추출하고, 못 찾은 칸은 비워 둡니다. 추출 후 등록 화면에서 확인·수정할 수 있습니다.</p>
          <textarea className="w-full rounded-xl border border-[#e1e5ea] p-4 text-sm outline-none focus:border-brand" rows={12} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="공고 전문을 붙여 넣으세요 (첫 줄은 공고명으로 인식)" />
          <div className="mt-4 flex justify-end gap-2"><Btn onClick={() => setPaste(null)}>취소</Btn>
            <Btn kind="primary" disabled={!paste.trim()} onClick={() => { setDraft({ ...blank, ...parseJobText(paste) }); setPaste(null); setEditing('new') }}>추출하고 등록 화면으로</Btn></div>
        </Modal>
      )}
      {editing && (
        <FormModal title={editing === 'new' ? '공고 등록' : '공고 수정'} onClose={() => setEditing(null)}>
          {(close) => <EntityForm fields={fields.map((f) => f.key === 'company' ? { ...f, placeholder: '목록에 없으면 회사 마스터에 자동 등록' } : f)}
            initial={(editing === 'new' ? draft : editing) as unknown as Record<string, unknown>}
            onCancel={close} onSubmit={save} />}
        </FormModal>
      )}
    </div>
  )
}
