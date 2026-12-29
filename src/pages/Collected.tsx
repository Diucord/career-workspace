import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader, Card, Badge, Btn, Empty, CompanyThumb, today } from '../components/ui'
import { usePublicData } from '../lib/publicData'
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
  const [open, setOpen] = useState<string | null>(null)

  const defense = useMemo(() => new Set(data?.companies.filter((c) => c.tags.includes('방산')).map((c) => c.id)), [data])
  const list = useMemo(() => (data?.jobs ?? []).filter((j) => j.status === 'open' && (!krOnly || j.kr) && (!defenseOnly || defense.has(j.companyId))
      && (!company || j.companyId === company) && `${j.title} ${j.company} ${j.techStack.join(' ')}`.toLowerCase().includes(q.toLowerCase()))
    .map((j) => ({ j, m: techMatch(j, projects) }))
    // 방산 우선 → 기술 일치율 → 최신
    .sort((a, b) => Number(defense.has(b.j.companyId)) - Number(defense.has(a.j.companyId)) || (b.m.score ?? -1) - (a.m.score ?? -1) || b.j.firstSeen.localeCompare(a.j.firstSeen)), [data, krOnly, defenseOnly, company, q, projects, defense])

  if (!data) return <p className="text-sub">불러오는 중…</p>
  const last = data.batch.last
  const withJobs = [...new Set(data.jobs.map((j) => j.companyId))]

  return (
    <div>
      <PageHeader title="수집 공고" desc={last ? `매일 아침 자동 수집 · 마지막 수집 ${last.at.slice(0, 16).replace('T', ' ')} · 진행 중 ${last.totals.open}건 (한국 근무 ${last.totals.kr}건)` : '아직 수집 결과가 없습니다.'} />
      <Card className="mb-6 !py-4">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <input className="min-w-48 flex-1 rounded-full bg-bg px-4 py-2.5 outline-none focus:ring-4 focus:ring-brand-soft" placeholder="공고명·기업·기술 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="rounded-full bg-bg px-4 py-2.5" value={company} onChange={(e) => setCompany(e.target.value)}>
            <option value="">전체 기업</option>{withJobs.map((id) => <option key={id} value={id}>{data.companies.find((c) => c.id === id)?.name}</option>)}</select>
          <label className="flex items-center gap-2"><input type="checkbox" checked={krOnly} onChange={(e) => setKrOnly(e.target.checked)} />한국 근무만</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={defenseOnly} onChange={(e) => setDefenseOnly(e.target.checked)} />방산만</label>
        </div>
      </Card>
      <p className="mb-4 text-xs text-sub">방산 기업은 항상 위에 정렬됩니다. 국내 대기업·방산사는 공식 사이트가 자동 수집을 지원하지 않는 경우가 많아 <Link to="/explore" className="font-semibold text-brand">기업 탐색</Link>의 채용 페이지 링크와 변경 감지를 함께 사용하세요. 기술 일치율은 합격 가능성이 아닙니다.</p>
      {list.length === 0 ? <Empty>조건에 맞는 공고가 없습니다. 필터를 바꿔 보세요.</Empty> : (
        <div className="space-y-4">{list.slice(0, 80).map(({ j, m }) => {
          const has = myJobs.items.some((x) => x.url === j.url)
          const isDef = defense.has(j.companyId)
          return (
            <Card key={j.id}>
              <div className="flex items-start gap-4">
                <CompanyThumb name={j.company} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-sub">{j.company}{isDef && <Badge tone="red">방산</Badge>}
                    {daysAgo(j.firstSeen) <= 3 && <Badge tone="blue">NEW</Badge>}{j.updatedAt && daysAgo(j.updatedAt) <= 7 && <Badge tone="amber">내용 변경</Badge>}{j.kr && <Badge tone="green">한국 근무</Badge>}</div>
                  <a href={j.url} target="_blank" rel="noreferrer" className="mt-0.5 block font-semibold hover:text-brand">{j.title}</a>
                  <div className="text-xs text-sub">{j.location} · 최초 수집 {j.firstSeen}</div>
                  {j.techStack.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{j.techStack.map((t) => <Badge key={t} tone={m.matched.includes(t) ? 'blue' : 'gray'}>{t}</Badge>)}</div>}
                  {open === j.id && <p className="mt-3 whitespace-pre-line rounded-xl bg-bg p-4 text-sm leading-6">{j.description || '본문이 수집되지 않았습니다.'}</p>}
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {m.score !== null && projects.length > 0 && <div className="text-xl font-bold text-brand">{m.score}%</div>}
                  <Btn onClick={() => setOpen(open === j.id ? null : j.id)}>{open === j.id ? '접기' : '내용'}</Btn>
                  <Btn kind={has ? 'ghost' : 'primary'} disabled={has} onClick={() => myJobs.add({ company: j.company, title: j.title, url: j.url, postedAt: j.postedAt || j.firstSeen, deadline: '', alwaysOpen: true, experience: '', location: j.location, employType: '', duties: j.description, required: '', preferred: '', techStack: j.techStack, stages: '', saved: true, excluded: false, checkedAt: today(), notes: '자동 수집 공고' })}>{has ? '저장됨' : '내 공고로 저장'}</Btn>
                </div>
              </div>
            </Card>)
        })}
          {list.length > 80 && <p className="text-center text-sm text-sub">상위 80건만 표시합니다. 필터로 좁혀 보세요. (전체 {list.length}건)</p>}
        </div>)}
    </div>
  )
}
