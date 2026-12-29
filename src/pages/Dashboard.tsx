import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Check, Plus, FileText, MessagesSquare } from 'lucide-react'
import { Badge, Btn, CompanyThumb, dday, today } from '../components/ui'
import { useCollection, useDoc } from '../lib/store'
import { techMatch } from '../lib/match'
import { usePublicData } from '../lib/publicData'
import { SELF_QA } from '../lib/seed'
import { STAGES, type Application, type DocItem, type Employment, type InterviewQ, type Job, type Profile, type Project, type Task } from '../lib/types'

const PLANNED = ['지원 검토', '서류 준비 중', '지원 예정']
const DONE = ['최종 합격', '불합격', '지원 철회']

function Section({ title, to, children, action }: { title: string; to?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="mb-12">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        {action ?? (to && <Link to={to} className="flex items-center text-sm font-semibold text-sub hover:text-brand">더보기<ChevronRight size={16} /></Link>)}
      </div>
      {children}
    </section>
  )
}
const Hint = ({ children }: { children: ReactNode }) => <div className="rounded-2xl bg-bg p-8 text-center text-sm text-sub">{children}</div>

export default function Dashboard() {
  const [profile] = useDoc<Profile>('profile', { name: '', email: '', phone: '', links: '', summary: '' })
  const jobs = useCollection<Job>('jobs').items
  const apps = useCollection<Application>('applications').items
  const tasks = useCollection<Task>('tasks').items
  const docs = useCollection<DocItem>('documents').items
  const projects = useCollection<Project>('projects').items
  const emps = useCollection<Employment>('employments').items
  const qs = useCollection<InterviewQ>('interviewQs').items
  const [qa] = useDoc<Record<string, string>>('selfQA', {})

  const pub = usePublicData()
  const defenseIds = new Set(pub?.companies.filter((c) => c.tags.includes('방산')).map((c) => c.id))
  const collected = (pub?.jobs ?? []).filter((j) => j.status === 'open' && j.kr)
    .map((j) => ({ j, m: techMatch(j, projects) }))
    .sort((a, b) => Number(defenseIds.has(b.j.companyId)) - Number(defenseIds.has(a.j.companyId)) || (b.m.score ?? -1) - (a.m.score ?? -1) || b.j.firstSeen.localeCompare(a.j.firstSeen)).slice(0, 6)
  const isOpen = (j: Job) => j.alwaysOpen || !j.deadline || (dday(j.deadline) ?? 0) >= 0
  const open = jobs.filter(isOpen)
  const recommended = open.filter((j) => !j.excluded && !apps.some((a) => a.jobId === j.id))
    .map((j) => ({ j, m: techMatch(j, projects) })).filter((x) => x.m.score !== null)
    .sort((a, b) => (b.m.score ?? 0) - (a.m.score ?? 0)).slice(0, 6)
  const soon = open.filter((j) => !j.alwaysOpen && j.deadline && (dday(j.deadline) ?? 99) <= 7).sort((a, b) => a.deadline.localeCompare(b.deadline))
  const drafts = docs.filter((d) => d.status !== '제출 완료').slice(-4).reverse()
  const ongoing = apps.filter((a) => !DONE.includes(a.stage))
  const planned = apps.filter((a) => PLANNED.includes(a.stage))
  const applied = apps.filter((a) => !PLANNED.includes(a.stage))
  const upcoming = apps.filter((a) => a.nextDate && a.nextDate >= today()).sort((a, b) => a.nextDate.localeCompare(b.nextDate)).slice(0, 5)
  const todo = tasks.filter((t) => !t.done && (!t.due || t.due <= today()))
  const prepared = qs.filter((q) => q.prepared).length
  const answered = SELF_QA.filter((s) => (qa[s.q] ?? '').trim()).length
  const stat = STAGES.map((s) => [s, apps.filter((a) => a.stage === s).length] as const).filter(([, n]) => n)

  const steps: [string, boolean, string][] = [
    ['기본정보 입력', !!profile.name, '/career'], ['재직 정보 입력', emps.length > 0, '/career'], ['프로젝트 입력', projects.length > 0, '/career'],
    ['관심 공고 등록', jobs.length > 0, '/jobs'], ['이력서 저장', docs.some((d) => d.kind === 'resume'), '/resume'],
  ]
  const stepDone = steps.filter((s) => s[1]).length

  return (
    <div>
      {/* 상단 배너 */}
      <div className="mb-12 rounded-3xl bg-brand-soft p-8 md:p-10">
        <div className="text-sm font-semibold text-brand">{new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</div>
        <h1 className="mt-2 text-[28px] font-bold leading-snug tracking-tight">
          {profile.name ? `${profile.name}님, ` : ''}오늘 마감 {soon.filter((j) => dday(j.deadline) === 0).length}건, 진행 중인 전형 {ongoing.filter((a) => !PLANNED.includes(a.stage)).length}건이에요
        </h1>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link to="/jobs"><Btn kind="primary"><Plus size={16} />공고 등록</Btn></Link>
          <Link to="/resume"><Btn className="!bg-white"><FileText size={16} />이력서 만들기</Btn></Link>
          <Link to="/interview"><Btn className="!bg-white"><MessagesSquare size={16} />면접 준비</Btn></Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {([['진행 중 공고', open.length], ['지원 예정', planned.length], ['지원 완료', applied.length], ['마감 임박(7일)', soon.length]] as const).map(([l, n]) => (
            <div key={l} className="rounded-2xl bg-white p-5"><div className="text-sm text-sub">{l}</div><div className="mt-1 text-3xl font-bold">{n}</div></div>))}
        </div>
      </div>

      {stepDone < steps.length && (
        <Section title="시작하기" action={<span className="text-sm font-semibold text-brand">{stepDone}/{steps.length} 완료</span>}>
          <div className="grid gap-3 md:grid-cols-5">
            {steps.map(([l, ok, to], i) => (
              <Link key={l} to={to} className={`rounded-2xl border p-5 transition ${ok ? 'border-brand/30 bg-brand-soft/50' : 'border-line hover:border-brand'}`}>
                <div className={`mb-3 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${ok ? 'bg-brand text-white' : 'bg-bg text-sub'}`}>{ok ? <Check size={15} /> : i + 1}</div>
                <div className="text-sm font-semibold">{l}</div>
              </Link>))}
          </div>
        </Section>
      )}

      <Section title="지원하기 좋은 공고" to="/recommend">
        {recommended.length === 0 ? <Hint>{projects.length === 0 ? '커리어 마스터에 프로젝트 기술 스택을 입력하고, 기술 스택이 있는 공고를 등록하면 일치율 순으로 보여드려요.' : '기술 스택이 입력된 미지원 공고가 없어요. 공고를 등록해 보세요.'}</Hint> : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recommended.map(({ j, m }) => (
              <Link key={j.id} to="/jobs" className="rounded-2xl border border-line p-5 transition hover:border-brand hover:shadow-md">
                <div className="flex items-center justify-between"><CompanyThumb name={j.company} /><span className="text-2xl font-bold text-brand">{m.score}%</span></div>
                <div className="mt-4 text-sm text-sub">{j.company}</div>
                <div className="mt-0.5 line-clamp-2 font-semibold leading-snug">{j.title}</div>
                <div className="mt-3 flex flex-wrap gap-1">{j.techStack.slice(0, 4).map((t) => <Badge key={t} tone={m.matched.includes(t) ? 'blue' : 'gray'}>{t}</Badge>)}</div>
                <div className="mt-3 text-xs text-sub">{j.alwaysOpen ? '상시채용' : j.deadline ? `D-${dday(j.deadline)} · ${j.deadline}` : '마감일 미정'}</div>
              </Link>))}
          </div>)}
        <p className="mt-3 text-xs text-sub">기술 스택 일치율 기준이며 합격 가능성이 아닙니다.</p>
      </Section>

      <Section title="새로 수집된 공고" to="/collected">
        {collected.length === 0 ? <Hint>수집된 한국 근무 공고가 없어요. 방산·대기업은 <Link to="/explore" className="font-semibold text-brand">기업 탐색</Link>에서 채용 페이지를 확인하세요.</Hint> : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {collected.map(({ j, m }) => (
              <a key={j.id} href={j.url} target="_blank" rel="noreferrer" className="rounded-2xl border border-line p-5 transition hover:border-brand hover:shadow-md">
                <div className="flex items-center justify-between"><CompanyThumb name={j.company} size={40} />{m.score !== null && projects.length > 0 && <span className="text-xl font-bold text-brand">{m.score}%</span>}</div>
                <div className="mt-3 flex items-center gap-1.5 text-sm text-sub">{j.company}{defenseIds.has(j.companyId) && <Badge tone="red">방산</Badge>}</div>
                <div className="mt-0.5 line-clamp-2 font-semibold leading-snug">{j.title}</div>
                <div className="mt-2 text-xs text-sub">{j.location} · 수집 {j.firstSeen}</div>
              </a>))}
          </div>)}
      </Section>

      <div className="grid gap-x-10 lg:grid-cols-2">
        <Section title="작성 중인 서류" to="/resume">
          {drafts.length === 0 ? <Hint>저장된 서류가 없어요. <Link to="/resume" className="font-semibold text-brand">이력서 만들기</Link></Hint> : (
            <div className="space-y-3">{drafts.map((d) => (
              <Link key={d.id} to={d.kind === 'resume' ? '/resume' : '/career-desc'} className="flex items-center gap-4 rounded-2xl border border-line p-4 hover:border-brand">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><FileText size={20} /></div>
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{d.title}</div><div className="text-xs text-sub">{d.createdAt} 저장</div></div>
                <Badge tone={d.status === '보완 필요' ? 'amber' : 'blue'}>{d.status}</Badge>
              </Link>))}</div>)}
        </Section>

        <Section title="진행 중인 지원" to="/applications">
          {ongoing.length === 0 ? <Hint>진행 중인 지원이 없어요.</Hint> : (
            <div className="space-y-3">{ongoing.slice(0, 5).map((a) => (
              <Link key={a.id} to="/applications" className="flex items-center gap-4 rounded-2xl border border-line p-4 hover:border-brand">
                <CompanyThumb name={a.company} size={40} />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{a.title}</div><div className="text-xs text-sub">{a.company}{a.nextDate ? ` · ${a.nextDate} ${a.nextNote}` : ''}</div></div>
                <Badge tone="blue">{a.stage}</Badge>
              </Link>))}</div>)}
        </Section>

        <Section title="마감 임박 공고" to="/jobs">
          {soon.length === 0 ? <Hint>7일 안에 마감되는 공고가 없어요.</Hint> : (
            <div className="space-y-3">{soon.slice(0, 5).map((j) => (
              <Link key={j.id} to="/jobs" className="flex items-center gap-4 rounded-2xl border border-line p-4 hover:border-brand">
                <CompanyThumb name={j.company} size={40} />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{j.title}</div><div className="text-xs text-sub">{j.company}</div></div>
                <Badge tone="red">D-{dday(j.deadline) === 0 ? 'Day' : dday(j.deadline)}</Badge>
              </Link>))}</div>)}
        </Section>

        <Section title="오늘 할 일과 일정" to="/tasks">
          {todo.length === 0 && upcoming.length === 0 ? <Hint>남은 할 일과 예정된 전형 일정이 없어요.</Hint> : (
            <div className="space-y-2 rounded-2xl border border-line p-5 text-sm">
              {todo.map((t) => <div key={t.id} className="flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-brand" />{t.title}</div>)}
              {upcoming.map((a) => <div key={a.id} className="flex items-center justify-between"><span>{a.company} · {a.nextNote || a.stage}</span><b>{a.nextDate}</b></div>)}
            </div>)}
        </Section>
      </div>

      <Section title="면접 준비" to="/interview">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-line p-5"><div className="text-sm text-sub">자문자답 5문항</div><div className="mt-1 text-2xl font-bold">{answered}<span className="text-base text-sub"> / {SELF_QA.length} 작성</span></div>
            <div className="mt-3 h-2 rounded-full bg-bg"><div className="h-2 rounded-full bg-brand" style={{ width: `${(answered / SELF_QA.length) * 100}%` }} /></div></div>
          <div className="rounded-2xl border border-line p-5"><div className="text-sm text-sub">예상 질문 준비 완료</div><div className="mt-1 text-2xl font-bold">{prepared}<span className="text-base text-sub"> / {qs.length}</span></div>
            <div className="mt-3 h-2 rounded-full bg-bg"><div className="h-2 rounded-full bg-brand" style={{ width: `${qs.length ? (prepared / qs.length) * 100 : 0}%` }} /></div></div>
          <div className="rounded-2xl border border-line p-5"><div className="text-sm text-sub">전형 단계별</div>
            <div className="mt-3 flex flex-wrap gap-2">{stat.length === 0 ? <span className="text-sm text-sub">지원 건이 없어요</span> : stat.map(([s, n]) => <Badge key={s} tone="blue">{s} {n}</Badge>)}</div></div>
        </div>
      </Section>
    </div>
  )
}
