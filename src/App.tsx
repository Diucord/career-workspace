import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { Presentation, LayoutDashboard, Sparkles, Briefcase, Building2, KanbanSquare, UserRound, FileText, ScrollText, FolderKanban,
  PenLine, ClipboardCheck, MessagesSquare, CalendarCheck, Wrench, Clock, Settings as Cog, Search, Menu, Radar, Compass, ScanSearch, Database } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Logo } from './components/Logo'
import Dashboard from './pages/Dashboard'
import Recommend from './pages/Recommend'
import Jobs from './pages/Jobs'
import Companies from './pages/Companies'
import Applications from './pages/Applications'
import Career from './pages/Career'
import Documents from './pages/Documents'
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

type NavItem = readonly [string, string, LucideIcon]
const NAV_GROUPS: { label: string; items: readonly NavItem[] }[] = [
  { label: '', items: [['/', '대시보드', LayoutDashboard]] },
  { label: '채용', items: [['/recommend', '맞춤 추천 공고', Sparkles], ['/collected', '수집 공고', Radar], ['/jobs', '채용 공고', Briefcase], ['/jd', 'JD 분석', ScanSearch], ['/explore', '기업 탐색', Compass], ['/companies', '회사 마스터', Building2], ['/applications', '지원 현황', KanbanSquare]] },
  { label: '내 커리어', items: [['/career', '커리어 마스터', UserRound]] },
  { label: '지원 서류', items: [['/resume', '이력서', FileText], ['/career-desc', '경력기술서', ScrollText], ['/portfolio', '포트폴리오', FolderKanban], ['/cover-letters', '자기소개서', PenLine], ['/review', 'HR 서류 평가·첨삭', ClipboardCheck]] },
  { label: '준비', items: [['/interview', '면접 준비', MessagesSquare], ['/assignment', '과제·PT 준비', Presentation], ['/data-dict', '데이터 사전', Database], ['/tasks', '일정 및 할 일', CalendarCheck]] },
  { label: '시스템', items: [['/skills', '스킬 관리', Wrench], ['/batch', '배치 관리', Clock], ['/settings', '환경 설정', Cog]] },
]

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

function Shell() {
  const [open, setOpen] = useState(false)
  const [ui] = useDoc<{ scale: number }>('ui', { scale: 100 })
  useEffect(() => { document.documentElement.style.fontSize = `${ui.scale}%` }, [ui.scale])
  const nav = (
    <nav className="space-y-6">
      {NAV_GROUPS.map((g) => (
        <div key={g.label || 'home'}>
          {g.label && <div className="mb-1.5 px-3 text-[11px] font-bold tracking-wide text-[#98a2b3]">{g.label}</div>}
          <div className="space-y-0.5">
            {g.items.map(([to, label, Icon]) => (
              <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
                className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition-colors ${isActive ? 'bg-brand-soft text-brand' : 'text-[#475467] hover:bg-bg'}`}>
                <Icon size={16} strokeWidth={2.1} />{label}
              </NavLink>))}
          </div>
        </div>))}
    </nav>
  )
  return (
    <div className="min-h-screen bg-white">
      <aside className="fixed inset-y-0 left-0 hidden w-[248px] overflow-y-auto border-r border-line bg-white px-4 py-6 lg:block">
        <NavLink to="/" className="mb-9 block px-3"><Logo /></NavLink>
        {nav}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-72 overflow-y-auto bg-white px-4 py-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-8 px-3"><Logo /></div>{nav}
          </aside>
        </div>)}
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-[1120px] items-center gap-3 px-5 md:px-8">
            <button className="cursor-pointer lg:hidden" aria-label="메뉴" onClick={() => setOpen(true)}><Menu size={22} /></button>
            <div className="lg:hidden"><Logo /></div>
            <div className="ml-auto w-full max-w-[360px]"><Search_ /></div>
          </div>
        </header>
        <main className="mx-auto max-w-[1120px] px-5 pb-24 pt-8 md:px-8 md:pt-10">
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
            <Route path="/career-desc" element={<Documents kind="career-desc" />} />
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
