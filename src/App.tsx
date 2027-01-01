import { useEffect, useState } from 'react'
import { HashRouter, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Briefcase, Building2, KanbanSquare, UserRound, FileText, MessagesSquare, CalendarCheck, Settings as Cog, Search, Menu, ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Logo } from './components/Logo'
import Dashboard from './pages/Dashboard'
import Recommend from './pages/Recommend'
import Jobs from './pages/Jobs'
import Companies from './pages/Companies'
import Applications from './pages/Applications'
import Career from './pages/Career'
import Resumes from './pages/Resumes'
import ResumeEditor from './pages/ResumeEditor'
import CoverLetters from './pages/CoverLetters'
import Interview from './pages/Interview'
import Tasks from './pages/Tasks'
import Settings from './pages/Settings'
import Placeholder from './pages/Placeholder'
import Skills from './pages/Skills'
import Explore from './pages/Explore'
import Collected from './pages/Collected'
import Batch from './pages/Batch'
import JdAnalysis from './pages/JdAnalysis'
import DataDict from './pages/DataDict'
import AssignmentPage from './pages/Assignment'
import { useCollection, useDoc } from './lib/store'
import type { Company, Job } from './lib/types'

// 사이드바 항목 하나가 세부 탭 여러 개를 묶는다. tabs가 2개 이상이면 본문 위에 세부 탭 바가 나온다.
type NavEntry = { label: string; icon: LucideIcon; tabs: readonly (readonly [string, string])[] }
const NAV_GROUPS: { label: string; items: readonly NavEntry[] }[] = [
  { label: '', items: [{ label: '대시보드', icon: LayoutDashboard, tabs: [['/', '대시보드']] }] },
  { label: '채용', items: [
    { label: '공고', icon: Briefcase, tabs: [['/recommend', '맞춤 추천'], ['/collected', '수집 공고'], ['/jobs', '채용 공고'], ['/jd', 'JD 분석']] },
    { label: '기업', icon: Building2, tabs: [['/explore', '기업 탐색'], ['/companies', '회사 마스터']] },
    { label: '지원 현황', icon: KanbanSquare, tabs: [['/applications', '지원 현황']] },
  ] },
  { label: '내 커리어', items: [{ label: '커리어 마스터', icon: UserRound, tabs: [['/career', '커리어 마스터']] }] },
  { label: '지원 서류', items: [{ label: '지원 서류', icon: FileText, tabs: [['/resume', '이력서·경력기술서'], ['/portfolio', '포트폴리오'], ['/cover-letters', '자기소개서'], ['/review', 'HR 평가·첨삭']] }] },
  { label: '준비', items: [
    { label: '면접·과제', icon: MessagesSquare, tabs: [['/interview', '면접 준비'], ['/assignment', '과제·PT 준비'], ['/data-dict', '데이터 사전']] },
    { label: '일정 및 할 일', icon: CalendarCheck, tabs: [['/tasks', '일정 및 할 일']] },
  ] },
  { label: '시스템', items: [{ label: '시스템', icon: Cog, tabs: [['/skills', '스킬 관리'], ['/batch', '배치 관리'], ['/settings', '환경 설정']] }] },
]
const inTab = (path: string, to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(to + '/'))
const findEntry = (path: string) => NAV_GROUPS.flatMap((g) => g.items).find((e) => e.tabs.some(([to]) => inTab(path, to)))

function SubTabs() {
  const { pathname } = useLocation()
  const entry = findEntry(pathname)
  if (!entry || entry.tabs.length < 2) return null
  return (
    <div className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {entry.tabs.map(([to, label]) => {
        const on = inTab(pathname, to)
        return (
          <NavLink key={to} to={to} className={`-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold ${on ? 'border-brand text-brand' : 'border-transparent text-sub hover:text-[#475467]'}`}>{label}</NavLink>)
      })}
    </div>
  )
}

function Search_() {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  const jobs = useCollection<Job>('jobs').items
  const companies = useCollection<Company>('companies').items
  const hits = q.trim() ? [
    ...jobs.filter((j) => `${j.company} ${j.title}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5).map((j) => ({ k: 'j' + j.id, t: `${j.company} · ${j.title}`, to: '/jobs', tag: '공고' })),
    ...companies.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).slice(0, 5).map((c) => ({ k: 'c' + c.id, t: c.name, to: '/companies', tag: '회사' })),
  ] : []
  return (
    <div className="relative w-full">
      <Search size={16} className="absolute left-3.5 top-3 text-sub" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="공고·회사 검색"
        className="w-full rounded-full bg-bg py-2.5 pl-10 pr-4 text-sm outline-none focus:ring-4 focus:ring-brand-soft" />
      {hits.length > 0 && (
        <div className="absolute z-40 mt-1 w-full rounded-xl border border-line bg-white p-1 shadow-lg">
          {hits.map((h) => (
            <button key={h.k} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-bg" onClick={() => { nav(h.to); setQ('') }}>
              <span className="rounded bg-brand-soft px-1.5 text-xs text-brand-dark">{h.tag}</span>{h.t}
            </button>))}
        </div>)}
    </div>
  )
}

const lsGet = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') as T } catch { return d } }

function Shell() {
  const [open, setOpen] = useState(false)
  const [closed, setClosed] = useState<string[]>(() => lsGet('cw-nav-closed', []))
  const [fold, setFold] = useState<boolean>(() => lsGet('cw-nav-fold', false))
  const toggleGroup = (l: string) => setClosed((c) => { const n = c.includes(l) ? c.filter((x) => x !== l) : [...c, l]; localStorage.setItem('cw-nav-closed', JSON.stringify(n)); return n })
  const toggleFold = () => setFold((f) => { localStorage.setItem('cw-nav-fold', JSON.stringify(!f)); return !f })
  const loc = useLocation()
  const [ui] = useDoc<{ scale: number }>('ui', { scale: 100 })
  useEffect(() => { document.documentElement.style.fontSize = `${ui.scale}%` }, [ui.scale])
  const nav = (
    <nav className="space-y-6">
      {NAV_GROUPS.map((g) => (
        <div key={g.label || 'home'}>
          {g.label && <button className="mb-1.5 flex w-full cursor-pointer items-center justify-between px-3 text-[11px] font-bold tracking-wide text-[#98a2b3] hover:text-[#667085]" onClick={() => toggleGroup(g.label)} aria-expanded={!closed.includes(g.label)}>
            {g.label}<ChevronDown size={13} className={`transition-transform ${closed.includes(g.label) ? '-rotate-90' : ''}`} /></button>}
          <div className="space-y-0.5">
            {g.items.filter(({ label }) => !g.label || !closed.includes(g.label) || findEntry(loc.pathname)?.label === label).map(({ label, icon: Icon, tabs }) => (
              <NavLink key={tabs[0][0]} to={tabs[0][0]} end={tabs[0][0] === '/'} onClick={() => setOpen(false)}
                className={() => `flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${findEntry(loc.pathname)?.label === label ? 'bg-brand-soft text-brand' : 'text-[#475467] hover:bg-bg'}`}>
                <Icon size={16} strokeWidth={2.1} />{label}
              </NavLink>))}
          </div>
        </div>))}
    </nav>
  )
  return (
    <div className="min-h-screen bg-white">
      <aside className={`fixed inset-y-0 left-0 hidden w-[248px] overflow-y-auto border-r border-line bg-white px-4 py-6 ${fold ? '' : 'lg:block'}`}>
        <NavLink to="/" className="mb-9 block px-3"><Logo /></NavLink>
        {nav}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-72 overflow-y-auto bg-white px-4 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-8 px-3"><Logo /></div>{nav}
          </aside>
        </div>)}
      <div className={fold ? '' : 'lg:pl-[248px]'}>
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-3 px-5 md:px-8">
            <button className="cursor-pointer lg:hidden" aria-label="메뉴" onClick={() => setOpen(true)}><Menu size={22} /></button>
            <button className="hidden cursor-pointer text-sub hover:text-ink lg:block" aria-label={fold ? '목차 펼치기' : '목차 접기'} title={fold ? '목차 펼치기' : '목차 접기'} onClick={toggleFold}>
              {fold ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}</button>
            <div className={fold ? '' : 'lg:hidden'}><Logo /></div>
            <div className="ml-auto w-full max-w-[360px]"><Search_ /></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1120px] px-5 pb-24 pt-8 md:px-8 md:pt-10">
          <SubTabs />
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/recommend" element={<Recommend />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/jd" element={<JdAnalysis />} />
            <Route path="/jd/:jobId" element={<JdAnalysis />} />
            <Route path="/data-dict" element={<DataDict />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/career" element={<Career />} />
            <Route path="/resume" element={<Resumes />} />
            <Route path="/resume/:id" element={<ResumeEditor />} />
            <Route path="/career-desc" element={<Navigate to="/resume" replace />} />
            <Route path="/portfolio" element={<Placeholder title="포트폴리오" stage="4단계" items={['프로젝트별 슬라이드 구성 (16:9)', '기업별 프로젝트 선정·순서 변경', 'HTML/PDF/PPTX 내보내기']} />} />
            <Route path="/cover-letters" element={<CoverLetters />} />
            <Route path="/review" element={<Placeholder title="HR 서류 평가·첨삭" stage="5단계" items={['채용담당자·현업 리더·기술 면접관 관점 모의 평가', '문장 Diff 편집, AI 문체 개선', '사실·수치 검증, 개인정보 노출 검사']} />} />
            <Route path="/interview" element={<Interview />} />
            <Route path="/assignment" element={<AssignmentPage />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/skills" element={<Skills />} />
            <Route path="/batch" element={<Batch />} />
            <Route path="/collected" element={<Collected />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/explore/:id" element={<Explore />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() { return <HashRouter><Shell /></HashRouter> }
