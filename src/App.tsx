import { useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Sparkles, Briefcase, Building2, KanbanSquare, UserRound, FileText, ScrollText, FolderKanban,
  PenLine, ClipboardCheck, MessagesSquare, CalendarCheck, Wrench, Clock, Settings as Cog, Search, Menu, ChevronDown, Radar, Compass } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Recommend from './pages/Recommend'
import Jobs from './pages/Jobs'
import Companies from './pages/Companies'
import Applications from './pages/Applications'
import Career from './pages/Career'
import Documents from './pages/Documents'
import CoverLetters from './pages/CoverLetters'
import Interview from './pages/Interview'
import Tasks from './pages/Tasks'
import Settings from './pages/Settings'
import Placeholder from './pages/Placeholder'
import Skills from './pages/Skills'
import Explore from './pages/Explore'
import Collected from './pages/Collected'
import Batch from './pages/Batch'
import { useCollection } from './lib/store'
import type { Company, Job } from './lib/types'

type NavItem = readonly [string, string, LucideIcon]
const NAV_GROUPS: { label: string; items: readonly NavItem[] }[] = [
  { label: '', items: [['/', '대시보드', LayoutDashboard]] },
  { label: '채용', items: [['/recommend', '맞춤 추천 공고', Sparkles], ['/collected', '수집 공고', Radar], ['/jobs', '채용 공고', Briefcase], ['/explore', '기업 탐색', Compass], ['/companies', '회사 마스터', Building2], ['/applications', '지원 현황', KanbanSquare]] },
  { label: '내 커리어', items: [['/career', '커리어 마스터', UserRound]] },
  { label: '지원 서류', items: [['/resume', '이력서', FileText], ['/career-desc', '경력기술서', ScrollText], ['/portfolio', '포트폴리오', FolderKanban], ['/cover-letters', '자기소개서', PenLine], ['/review', 'HR 서류 평가·첨삭', ClipboardCheck]] },
  { label: '준비', items: [['/interview', '면접 준비', MessagesSquare], ['/tasks', '일정 및 할 일', CalendarCheck]] },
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
  const navCls = ({ isActive }: { isActive: boolean }) => `rounded-lg px-3 py-2 text-[15px] font-semibold transition-colors ${isActive ? 'text-brand' : 'text-ink hover:bg-bg'}`
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-2 px-5">
          <button className="mr-1 cursor-pointer lg:hidden" aria-label="메뉴" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <NavLink to="/" className="mr-4 shrink-0 text-xl font-extrabold tracking-tight">career<span className="text-brand">.</span></NavLink>
          <nav className="hidden items-center lg:flex">
            {NAV_GROUPS.map((g) => g.items.length === 1 ? (
              <NavLink key={g.items[0][0]} to={g.items[0][0]} end className={navCls}>{g.label || '홈'}</NavLink>
            ) : (
              <div key={g.label} className="group relative">
                <button className="flex cursor-pointer items-center gap-0.5 rounded-lg px-3 py-2 text-[15px] font-semibold hover:bg-bg">{g.label}<ChevronDown size={14} /></button>
                <div className="invisible absolute left-0 top-full z-40 min-w-48 pt-1 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                  <div className="rounded-xl border border-line bg-white p-1.5 shadow-lg">
                    {g.items.map(([to, label, Icon]) => (
                      <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand-soft text-brand' : 'hover:bg-bg'}`}><Icon size={16} />{label}</NavLink>))}
                  </div>
                </div>
              </div>))}
          </nav>
          <div className="ml-auto w-full max-w-[280px]"><Search_ /></div>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="h-full w-72 overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            {NAV_GROUPS.map((g) => (
              <div key={g.label || 'home'} className="mb-5">
                {g.label && <div className="mb-1 px-3 text-xs font-semibold text-sub">{g.label}</div>}
                {g.items.map(([to, label, Icon]) => (
                  <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
                    className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium ${isActive ? 'bg-brand-soft text-brand' : ''}`}><Icon size={18} />{label}</NavLink>))}
              </div>))}
          </aside>
        </div>)}
      <main className="mx-auto max-w-[1200px] px-5 pb-24 pt-8 md:pt-10">
        <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/recommend" element={<Recommend />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/companies" element={<Companies />} />
            <Route path="/applications" element={<Applications />} />
            <Route path="/career" element={<Career />} />
            <Route path="/resume" element={<Documents kind="resume" />} />
            <Route path="/career-desc" element={<Documents kind="career-desc" />} />
            <Route path="/portfolio" element={<Placeholder title="포트폴리오" stage="4단계" items={['프로젝트별 슬라이드 구성 (16:9)', '기업별 프로젝트 선정·순서 변경', 'HTML/PDF/PPTX 내보내기']} />} />
            <Route path="/cover-letters" element={<CoverLetters />} />
            <Route path="/review" element={<Placeholder title="HR 서류 평가·첨삭" stage="5단계" items={['채용담당자·현업 리더·기술 면접관 관점 모의 평가', '문장 Diff 편집, AI 문체 개선', '사실·수치 검증, 개인정보 노출 검사']} />} />
            <Route path="/interview" element={<Interview />} />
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
  )
}

export default function App() { return <HashRouter><Shell /></HashRouter> }
