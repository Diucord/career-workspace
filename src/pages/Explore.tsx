import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExternalLink, Plus, Check, Shield } from 'lucide-react'
import { PageHeader, Tabs, Badge, Btn, Card, CompanyThumb, Empty, today } from '../components/ui'
import { usePublicData, prio, type PubCompany, type PubData } from '../lib/publicData'
import { useCollection } from '../lib/store'
import { techMatch } from '../lib/match'
import type { Company, Job, Project } from '../lib/types'

const TABS = ['전체', '상장사', '방산', '공공·연구기관', '대기업', '외국계', '국내 IT'] as const

export default function Explore() {
  const data = usePublicData()
  const { id } = useParams()
  const nav = useNavigate()
  const [tab, setTab] = useState<(typeof TABS)[number]>('전체')
  const [q, setQ] = useState('')
  if (!data) return <p className="text-sub">불러오는 중…</p>

  const list = [...data.companies]
    .filter((c) => (tab === '전체' || (tab === '상장사' ? !!c.listed : c.tags.includes(tab))) && c.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => prio(a) - prio(b) || a.name.localeCompare(b.name))
  const sel = data.companies.find((c) => c.id === id)

  return (
    <div>
      <PageHeader title="기업 탐색" desc="대기업·외국계·방산 기업의 공식 인재상과 채용 정보를 모았습니다. KAI가 1순위, ADD 같은 방산 공공기관이 그다음이며 항상 맨 위에 고정됩니다." />
      <div className="grid gap-8 lg:grid-cols-[340px_1fr]">
        <div>
          <input className="mb-4 w-full rounded-full bg-bg px-4 py-2.5 text-sm outline-none focus:ring-4 focus:ring-brand-soft" placeholder="기업 검색" value={q} onChange={(e) => setQ(e.target.value)} />
          <Tabs tabs={TABS} value={tab} onChange={setTab} />
          <div className="space-y-2">
            {list.map((c) => {
              const n = data.jobs.filter((j) => j.companyId === c.id && j.status === 'open').length
              return (
                <button key={c.id} onClick={() => nav(`/explore/${c.id}`)}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition ${c.id === id ? 'border-brand bg-brand-soft' : 'border-line hover:border-brand'}`}>
                  <CompanyThumb name={c.name} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{c.name}</div>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      {prio(c) === 1 && <Badge tone="blue">1순위</Badge>}{c.listed && <Badge tone="gray">{c.listed}</Badge>}{c.tags.map((t) => <Badge key={t} tone={t === '방산' ? 'red' : 'gray'}>{t}</Badge>)}
                      {data.talent[c.id] && <Badge tone="green">인재상</Badge>}
                      {n > 0 && <Badge tone="blue">공고 {n}</Badge>}
                    </div>
                  </div>
                </button>)
            })}
            {list.length === 0 && <Empty>조건에 맞는 기업이 없습니다.</Empty>}
          </div>
        </div>
        <div>{sel ? <Detail c={sel} data={data} /> : <Empty>왼쪽에서 기업을 선택하면 인재상과 채용 정보가 여기에 표시됩니다.</Empty>}</div>
      </div>
    </div>
  )
}

function Detail({ c, data }: { c: PubCompany; data: PubData }) {
  const master = useCollection<Company>('companies')
  const myJobs = useCollection<Job>('jobs')
  const projects = useCollection<Project>('projects').items
  const nav = useNavigate()
  const talent = data.talent[c.id]
  const watch = data.watch[c.id]
  const reviews = data.reviews?.[c.id]
  const jobs = data.jobs.filter((j) => j.companyId === c.id && j.status === 'open')
    .sort((a, b) => Number(b.kr) - Number(a.kr) || b.firstSeen.localeCompare(a.firstSeen))
  const inMaster = master.items.find((m) => m.name === c.name)

  function addToMaster() {
    master.add({ name: c.name, homepage: c.homepage, careersUrl: c.careersUrl, industry: c.tags.includes('방산') ? '방산' : '', size: c.tags.includes('외국계') ? '외국계' : c.tags.includes('대기업') ? '대기업' : '',
      location: '', roles: '', interest: c.tags.includes('방산') ? '높음' : '', priority: '', talent: talent?.text ?? '', strategy: '',
      sourceUrl: talent?.sourceUrl ?? c.homepage, checkedAt: talent?.checkedAt ?? today(), notes: '' })
  }
  const [saved, setSaved] = useState<Set<string>>(new Set())

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-4">
        <CompanyThumb name={c.name} size={56} />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold">{c.name}</h2>
          <div className="mt-1 flex flex-wrap gap-1">{c.tags.map((t) => <Badge key={t} tone={t === '방산' ? 'red' : 'gray'}>{t}</Badge>)}</div>
        </div>
        <Btn kind={inMaster ? 'ghost' : 'primary'} disabled={!!inMaster} onClick={addToMaster}>{inMaster ? <><Check size={15} />회사 마스터에 있음</> : <><Plus size={15} />회사 마스터에 추가</>}</Btn>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {[['공식 홈페이지', c.homepage], ['채용 페이지', c.careersUrl], ['지원 사이트', c.applyUrl]].filter(([, u]) => u).map(([l, u]) => (
          <a key={l} href={u} target="_blank" rel="noreferrer"><Btn><ExternalLink size={14} />{l}</Btn></a>))}
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between"><h3 className="text-lg font-bold">인재상 (공식 페이지 발췌)</h3>
          {talent && <a className="text-sm font-semibold text-brand" href={talent.sourceUrl} target="_blank" rel="noreferrer">원문 보기</a>}</div>
        {talent ? (<>
          <div className="whitespace-pre-line text-[15px] leading-7">{talent.text}</div>
          <p className="mt-4 border-t border-line pt-3 text-xs text-sub">출처: {talent.sourceUrl} · 수집 {talent.fetchedAt} · 최종 확인 {talent.checkedAt}. 페이지 본문을 자동 추출한 것이라 메뉴 문구가 섞였을 수 있으니 원문과 대조하세요.</p>
        </>) : (
          <p className="text-sm text-sub">공식 인재상 페이지를 아직 확인하지 못했습니다. 확인되지 않은 내용은 채워 넣지 않습니다. 공식 페이지 주소를 알면 <code>scripts/companies.json</code>의 <code>talentUrl</code>에 넣으면 다음 수집부터 자동으로 채워집니다.{c.note && ` (${c.note})`}</p>)}
      </Card>

      {watch && (
        <div className="flex items-center gap-2 rounded-2xl bg-bg p-4 text-sm">
          <Shield size={16} className="text-brand" />채용 안내 페이지 변경 감지 · 최종 확인 {watch.checkedAt} ·
          {watch.changedAt ? <b className="text-brand">{watch.changedAt}에 내용이 바뀌었습니다. 새 공고가 올라왔을 수 있어요.</b> : ' 변경 이력 없음(첫 수집 이후)'}
        </div>)}

      <Card>
        <h3 className="mb-1 text-lg font-bold">합격·면접 후기 링크 {reviews && reviews.items.length > 0 && <span className="text-sub">({reviews.items.length})</span>}</h3>
        <p className="mb-3 text-xs text-sub">네이버·카카오 블로그 검색 결과의 제목·링크·요약 일부만 보여 줍니다. 본문은 링크로 직접 읽으세요. 개인 후기라 사실과 다를 수 있습니다.</p>
        {reviews && reviews.items.length > 0 ? (
          <ul className="space-y-3">{reviews.items.map((v) => (
            <li key={v.link}><a href={v.link} target="_blank" rel="noreferrer" className="font-semibold hover:text-brand">{v.title}</a>
              <div className="text-xs text-sub">{v.blog} · {v.date} · {v.src === 'naver' ? '네이버' : '카카오'}</div>
              <p className="mt-0.5 text-sm text-sub">{v.snippet}</p></li>))}</ul>
        ) : <p className="text-sm text-sub">{reviews ? '검색된 후기가 없습니다.' : '아직 수집되지 않았습니다. GitHub Secrets에 네이버·카카오 검색 API 키를 넣으면 매일 07시 배치에서 채워집니다.'}</p>}
      </Card>

      <div>
        <h3 className="mb-3 text-lg font-bold">수집된 채용 공고 {jobs.length > 0 && <span className="text-sub">({jobs.length})</span>}</h3>
        {jobs.length === 0 ? (
          <Empty>{c.autoJobs ? '현재 조건에 맞는 공고가 없습니다.' : '이 기업은 공식 채용 사이트가 자동 수집을 지원하지 않아(JS 렌더링·접수 사이트 분리) 아직 공고를 가져오지 못합니다. 채용 페이지에서 공고를 복사해 "채용 공고 > 공고 붙여넣기"로 등록하세요.'}</Empty>
        ) : (
          <div className="space-y-3">{jobs.slice(0, 15).map((j) => {
            const m = techMatch(j, projects); const has = myJobs.items.some((x) => x.url === j.url) || saved.has(j.id)
            return (
              <div key={j.id} className="rounded-2xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><a href={j.url} target="_blank" rel="noreferrer" className="font-semibold hover:text-brand">{j.title}</a>
                    <div className="text-xs text-sub">{j.location} · 최초 수집 {j.firstSeen}{j.kr && ' · 한국 근무'}</div></div>
                  <Btn disabled={has} onClick={() => { myJobs.add({ company: j.company, title: j.title, url: j.url, postedAt: j.postedAt || j.firstSeen, deadline: '', alwaysOpen: true, experience: '', location: j.location, employType: '', duties: j.description, required: '', preferred: '', techStack: j.techStack, stages: '', saved: true, excluded: false, checkedAt: today(), notes: '자동 수집 공고' }); setSaved(new Set(saved).add(j.id)) }}>{has ? '저장됨' : '내 공고로 저장'}</Btn>
                </div>
                {j.techStack.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{j.techStack.map((t) => <Badge key={t} tone={m.matched.includes(t) ? 'blue' : 'gray'}>{t}</Badge>)}</div>}
              </div>)
          })}
            {jobs.length > 15 && <Btn onClick={() => nav('/collected')}>수집 공고 전체 보기 ({jobs.length})</Btn>}
          </div>)}
      </div>
    </div>
  )
}
