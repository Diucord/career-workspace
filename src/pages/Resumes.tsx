import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Copy, Trash2, FileText, Lock } from 'lucide-react'
import { PageHeader, Badge, Btn, CompanyThumb, Empty, today } from '../components/ui'
import { useCollection, useDoc } from '../lib/store'
import type { DocItem, Profile, Project, Resume } from '../lib/types'
import { SectionTitle } from '../components/SectionTitle'

const TONE = { '작성 중': 'amber', '작성 완료': 'blue', '제출 완료': 'green' } as const

export function newResumeDefaults(profile: Profile, projects: Project[]): Omit<Resume, 'id'> {
  return {
    title: '새 이력서', company: '', jobTitle: '', status: '작성 중', summary: profile.summary,
    projectIds: [...projects].sort((a, b) => (b.start || '').localeCompare(a.start || '')).filter((p) => p.isPublic).map((p) => p.id),
    includeEdu: true, includeExtras: true, fontSize: 15, updatedAt: today(), snapshot: '',
  }
}

export default function Resumes() {
  const { items, add, remove } = useCollection<Resume>('resumes')
  const projects = useCollection<Project>('projects').items
  const legacy = useCollection<DocItem>('documents').items.filter((d) => d.kind === 'resume')
  const [profile] = useDoc<Profile>('profile', { name: '', email: '', phone: '', links: '', summary: '' })
  const nav = useNavigate()
  const [filter, setFilter] = useState('전체')

  const companies = useMemo(() => ['전체', '마스터', ...new Set(items.map((r) => r.company).filter(Boolean))], [items])
  const shown = items.filter((r) => filter === '전체' || (filter === '마스터' ? !r.company : r.company === filter))
  const groups = useMemo(() => {
    const m = new Map<string, Resume[]>()
    for (const r of shown) { const k = r.company || '마스터 이력서'; m.set(k, [...(m.get(k) ?? []), r]) }
    return [...m.entries()].sort((a, b) => (a[0] === '마스터 이력서' ? -1 : b[0] === '마스터 이력서' ? 1 : a[0].localeCompare(b[0])))
  }, [shown])

  const create = (company = '') => { const r = add({ ...newResumeDefaults(profile, projects), company, title: company ? `${company} 지원용` : '마스터 이력서' }); nav(`/resume/${r.id}`) }

  return (
    <div>
      <PageHeader title="이력서" desc="이력서를 여러 개 만들고 회사별로 따로 관리하세요. 내용은 커리어 마스터에서 불러오고, 이력서마다 소개글·포함할 프로젝트·글자 크기를 다르게 둘 수 있어요."
        actions={<Btn kind="primary" onClick={() => create()}><Plus size={16} />새 이력서 작성</Btn>} />
      {items.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          {companies.map((c) => (
            <button key={c} onClick={() => setFilter(c)} className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold ${filter === c ? 'bg-ink text-white' : 'bg-bg text-sub hover:bg-[#eceef2]'}`}>{c}</button>))}
        </div>)}
      {items.length === 0 ? (
        <div className="grid gap-5 md:grid-cols-3">
          <button onClick={() => create()} className="flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line text-sub transition hover:border-brand hover:text-brand">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg"><Plus /></span><span className="font-semibold">첫 이력서 만들기</span></button>
          <div className="md:col-span-2"><Empty>커리어 마스터에 경력·프로젝트를 입력해 두면 이력서에 자동으로 채워집니다. <Link to="/career" className="font-semibold text-brand">커리어 마스터 열기 →</Link></Empty></div>
        </div>
      ) : groups.map(([company, list]) => (
        <section key={company} className="mb-12">
          <div className="mb-4 flex items-center gap-3">
            {company !== '마스터 이력서' && <CompanyThumb name={company} size={32} />}
            <h2 className="text-xl font-bold">{company}</h2><span className="text-sm text-sub">{list.length}개</span>
            {company !== '마스터 이력서' && <button className="ml-auto cursor-pointer text-sm font-semibold text-brand" onClick={() => create(company)}>+ 이 회사용 추가</button>}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((r) => (
              <div key={r.id} className="group relative rounded-2xl border border-line p-6 transition hover:border-brand hover:shadow-md">
                <Link to={`/resume/${r.id}`} className="block">
                  <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">{r.status === '제출 완료' ? <Lock size={20} /> : <FileText size={20} />}</div>
                  <div className="font-bold leading-snug">{r.title}</div>
                  <div className="mt-1 text-sm text-sub">{r.jobTitle || '지원 직무 미입력'}</div>
                  <div className="mt-5 flex items-center justify-between"><Badge tone={TONE[r.status]}>{r.status}</Badge><span className="text-xs text-sub">{r.updatedAt} 수정</span></div>
                </Link>
                <div className="absolute right-3 top-3 hidden gap-1 group-hover:flex">
                  <button title="복제" className="cursor-pointer rounded-lg bg-white p-2 text-sub shadow hover:text-brand" onClick={() => add({ ...r, title: r.title + ' (복사)', status: '작성 중', snapshot: '', updatedAt: today() })}><Copy size={15} /></button>
                  {r.status !== '제출 완료' && <button title="삭제" className="cursor-pointer rounded-lg bg-white p-2 text-sub shadow hover:text-red-600" onClick={() => { if (confirm('이력서를 삭제할까요?')) remove(r.id) }}><Trash2 size={15} /></button>}
                </div>
              </div>))}
          </div>
        </section>))}
      {legacy.length > 0 && (
        <section className="mt-4"><SectionTitle>이전에 저장한 텍스트 이력서</SectionTitle>
          <div className="space-y-2">{legacy.map((d) => <div key={d.id} className="rounded-xl bg-bg p-4 text-sm"><b>{d.title}</b> <span className="text-sub">{d.createdAt} · {d.status}</span></div>)}</div></section>)}
    </div>
  )
}
