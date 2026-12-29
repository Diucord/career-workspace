import { Link } from 'react-router-dom'
import { PageHeader, Card, Badge, Empty, dday, today } from '../components/ui'
import { useCollection } from '../lib/store'
import { STAGES, type Application, type DocItem, type Job, type Project, type Task } from '../lib/types'

export default function Dashboard() {
  const jobs = useCollection<Job>('jobs').items
  const apps = useCollection<Application>('applications').items
  const tasks = useCollection<Task>('tasks').items
  const docs = useCollection<DocItem>('documents').items
  const projects = useCollection<Project>('projects').items

  const open = jobs.filter((j) => j.alwaysOpen || (dday(j.deadline) ?? 0) >= 0)
  const unapplied = open.filter((j) => !apps.some((a) => a.jobId === j.id))
  const soon = open.filter((j) => !j.alwaysOpen && j.deadline && (dday(j.deadline) ?? 99) <= 7).sort((a, b) => a.deadline.localeCompare(b.deadline))
  const ongoing = apps.filter((a) => !['지원 검토', '서류 준비 중', '지원 예정', '최종 합격', '불합격', '지원 철회'].includes(a.stage))
  const planned = apps.filter((a) => ['지원 검토', '서류 준비 중', '지원 예정'].includes(a.stage))
  const applied = apps.filter((a) => !['지원 검토', '서류 준비 중', '지원 예정'].includes(a.stage))
  const todo = tasks.filter((t) => !t.done && (!t.due || t.due <= today()))
  const upcoming = apps.filter((a) => a.nextDate && a.nextDate >= today()).sort((a, b) => a.nextDate.localeCompare(b.nextDate))
  const stat = STAGES.map((s) => [s, apps.filter((a) => a.stage === s).length] as const).filter(([, n]) => n)
  const monthly = Object.entries(applied.reduce<Record<string, number>>((m, a) => { const k = (a.appliedAt || '').slice(0, 7); if (k) m[k] = (m[k] ?? 0) + 1; return m }, {})).sort()

  const tiles: [string, number, string][] = [
    ['진행 중 공고', open.length, '/jobs'], ['미지원', unapplied.length, '/jobs'], ['지원 예정', planned.length, '/applications'],
    ['지원 완료', applied.length, '/applications'], ['진행 중 전형', ongoing.length, '/applications'], ['마감 임박(7일)', soon.length, '/jobs'],
  ]

  if (!jobs.length && !apps.length && !projects.length)
    return (<div><PageHeader title="대시보드" />
      <Empty>아직 데이터가 없습니다. 먼저 <Link to="/career" className="text-brand">커리어 마스터</Link>에 경력·프로젝트를 입력하고, <Link to="/jobs" className="text-brand">채용 공고</Link>를 등록하세요.<br />통계는 입력한 실제 데이터로만 표시됩니다.</Empty></div>)

  return (
    <div>
      <PageHeader title="대시보드" desc="입력한 데이터 기준 현황입니다." />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {tiles.map(([l, n, to]) => (
          <Link key={l} to={to}><Card className="hover:border-brand"><div className="text-xs text-sub">{l}</div><div className="mt-1 text-3xl font-bold">{n}</div></Card></Link>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><h3 className="mb-3 font-bold">마감 임박 공고</h3>
          {soon.length === 0 ? <p className="text-sm text-sub">7일 내 마감 공고가 없습니다.</p> : soon.map((j) => (
            <div key={j.id} className="flex items-center justify-between py-1 text-sm"><span>{j.company} · {j.title}</span><Badge tone="red">D-{dday(j.deadline)}</Badge></div>))}</Card>
        <Card><h3 className="mb-3 font-bold">다음 전형 일정</h3>
          {upcoming.length === 0 ? <p className="text-sm text-sub">예정된 전형 일정이 없습니다.</p> : upcoming.map((a) => (
            <div key={a.id} className="flex justify-between py-1 text-sm"><span>{a.company} · {a.nextNote || a.stage}</span><b>{a.nextDate}</b></div>))}</Card>
        <Card><h3 className="mb-3 font-bold">오늘 할 일</h3>
          {todo.length === 0 ? <p className="text-sm text-sub">남은 할 일이 없습니다.</p> : todo.map((t) => <div key={t.id} className="py-1 text-sm">• {t.title}</div>)}</Card>
        <Card><h3 className="mb-3 font-bold">전형 단계별</h3>
          {stat.length === 0 ? <p className="text-sm text-sub">지원 건이 없습니다.</p> : <div className="flex flex-wrap gap-2">{stat.map(([s, n]) => <Badge key={s} tone="blue">{s} {n}</Badge>)}</div>}</Card>
        <Card><h3 className="mb-3 font-bold">월별 지원 (지원일 기준)</h3>
          {monthly.length === 0 ? <p className="text-sm text-sub">지원일이 기록된 건이 없습니다.</p> : monthly.map(([m, n]) => <div key={m} className="flex justify-between py-1 text-sm"><span>{m}</span><b>{n}건</b></div>)}</Card>
        <Card><h3 className="mb-3 font-bold">최근 저장한 문서</h3>
          {docs.length === 0 ? <p className="text-sm text-sub">저장된 문서가 없습니다.</p> : [...docs].reverse().slice(0, 5).map((d) => <div key={d.id} className="flex justify-between py-1 text-sm"><span>{d.title}</span><Badge>{d.status}</Badge></div>)}</Card>
      </div>
    </div>
  )
}
