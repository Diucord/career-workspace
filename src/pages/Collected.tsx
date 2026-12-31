import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader, Card, Empty, Modal, today } from '../components/ui'
import { JobCard } from '../components/JobCard'
import { usePublicData, prioMap, jobCat, JOB_CATS, type JobCat } from '../lib/publicData'
import { useCollection } from '../lib/store'
import { techMatch } from '../lib/match'
import type { Job, Project } from '../lib/types'

const daysAgo = (d: string) => (Date.now() - new Date(d).getTime()) / 86400000

export default function Collected() {
  const data = usePublicData()
  const myJobs = useCollection<Job>('jobs')
  const projects = useCollection<Project>('projects').items
  const [krOnly, setKrOnly] = useState(true)
  const [defenseOnly, setDefenseOnly] = useState(false)
  const [company, setCompany] = useState('')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<JobCat | ''>('')
  const [open, setOpen] = useState<string | null>(null)

  const pr = useMemo(() => prioMap(data?.companies), [data])
  const defense = useMemo(() => new Set(data?.companies.filter((c) => c.tags.includes('방산')).map((c) => c.id)), [data])
  const base = useMemo(() => (data?.jobs ?? []).filter((j) => j.status === 'open' && (!krOnly || j.kr) && (!defenseOnly || defense.has(j.companyId))
      && (!company || j.companyId === company) && `${j.title} ${j.company} ${j.techStack.join(' ')}`.toLowerCase().includes(q.toLowerCase())), [data, krOnly, defenseOnly, company, q, defense])
  const counts = useMemo(() => { const m = new Map<JobCat, number>(); base.forEach((j) => m.set(jobCat(j), (m.get(jobCat(j)) ?? 0) + 1)); return m }, [base])
  const list = useMemo(() => (data?.jobs ?? []).filter((j) => j.status === 'open' && (!krOnly || j.kr) && (!defenseOnly || defense.has(j.companyId)) && (!cat || jobCat(j) === cat)
      && (!company || j.companyId === company) && `${j.title} ${j.company} ${j.techStack.join(' ')}`.toLowerCase().includes(q.toLowerCase()))
    .map((j) => ({ j, m: techMatch(j, projects) }))
    // 관심 순위(KAI→공공 방산→방산) → 기술 일치율 → 최신
    .sort((a, b) => (pr.get(a.j.companyId) ?? 9) - (pr.get(b.j.companyId) ?? 9) || (b.m.score ?? -1) - (a.m.score ?? -1) || b.j.firstSeen.localeCompare(a.j.firstSeen)), [data, krOnly, defenseOnly, company, q, cat, projects, defense, pr])

  if (!data) return <p className="text-sub">불러오는 중…</p>
  const last = data.batch.last
  const withJobs = [...new Set(data.jobs.map((j) => j.companyId))]

  return (
    <div>
      <PageHeader title="수집 공고" desc={last ? `매일 아침 자동 수집 · 마지막 수집 ${last.at.slice(0, 16).replace('T', ' ')} · 진행 중 ${last.totals.open}건 (한국 근무 ${last.totals.kr}건)` : '아직 수집 결과가 없습니다.'} />
      <Card className="mb-8 !py-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <input className="min-w-48 flex-1 rounded-full bg-bg px-4 py-2.5 outline-none focus:ring-4 focus:ring-brand-soft" placeholder="공고명·기업·기술 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="rounded-full bg-bg px-4 py-2.5" value={company} onChange={(e) => setCompany(e.target.value)}>
            <option value="">전체 기업</option>{withJobs.map((id) => <option key={id} value={id}>{data.companies.find((c) => c.id === id)?.name}</option>)}</select>
          <label className="flex items-center gap-2"><input type="checkbox" checked={krOnly} onChange={(e) => setKrOnly(e.target.checked)} />한국 근무만</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={defenseOnly} onChange={(e) => setDefenseOnly(e.target.checked)} />방산만</label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
          {(['', ...JOB_CATS] as (JobCat | '')[]).map((c) => {
            const n = c ? counts.get(c) ?? 0 : base.length
            if (c && n === 0) return null
            return <button key={c || 'all'} onClick={() => setCat(c)} className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${cat === c ? 'bg-brand text-white' : 'bg-bg text-[#475467] hover:bg-[#eceef2]'}`}>{c || '전체'} <span className={cat === c ? 'text-white/80' : 'text-sub'}>{n}</span></button>
          })}
        </div>
      </Card>
      <p className="mb-4 text-xs text-sub">방산 기업은 항상 위에 정렬됩니다. 국내 대기업·방산사는 공식 사이트가 자동 수집을 지원하지 않는 경우가 많아 <Link to="/explore" className="font-semibold text-brand">기업 탐색</Link>의 채용 페이지 링크와 변경 감지를 함께 사용하세요. 기술 일치율은 합격 가능성이 아닙니다.</p>
      {list.length === 0 ? <Empty>조건에 맞는 공고가 없습니다. 필터를 바꿔 보세요.</Empty> : (
        <>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{list.slice(0, 60).map(({ j, m }) => {
            const has = myJobs.items.some((x) => x.url === j.url)
            return (
              <JobCard key={j.id} company={j.company} title={j.title} href={j.url} meta={`${j.location} · 수집 ${j.firstSeen}`}
                tags={j.techStack} matched={m.matched} score={projects.length > 0 ? m.score : null} defense={defense.has(j.companyId)} top={pr.get(j.companyId) === 1}
                isNew={daysAgo(j.firstSeen) <= 3} changed={!!j.updatedAt && daysAgo(j.updatedAt) <= 7} saved={has}
                onDetail={() => setOpen(j.id)}
                onSave={() => { if (!has) myJobs.add({ company: j.company, title: j.title, url: j.url, postedAt: j.postedAt || j.firstSeen, deadline: '', alwaysOpen: true, experience: '', location: j.location, employType: '', duties: j.description, required: '', preferred: '', techStack: j.techStack, stages: '', saved: true, excluded: false, checkedAt: today(), notes: '자동 수집 공고' }) }} />)
          })}</div>
          {list.length > 60 && <p className="mt-8 text-center text-sm text-sub">상위 60건만 표시합니다. 필터로 좁혀 보세요. (전체 {list.length}건)</p>}
        </>)}
      {open && (() => { const j = list.find((x) => x.j.id === open)?.j; return j ? (
        <Modal title={`${j.company} · ${j.title}`} onClose={() => setOpen(null)}>
          <p className="mb-3 text-xs text-sub">{j.location} · 출처 <a className="text-brand" href={j.url} target="_blank" rel="noreferrer">원문 공고</a></p>
          <p className="whitespace-pre-line text-sm leading-7">{j.description || '본문이 수집되지 않았습니다.'}</p>
        </Modal>) : null })()}
    </div>
  )
}
