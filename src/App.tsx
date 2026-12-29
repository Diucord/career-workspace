import { useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom'
import { LayoutDashboard, Sparkles, Briefcase, Building2, KanbanSquare, UserRound, FileText, ScrollText, FolderKanban,
  PenLine, ClipboardCheck, MessagesSquare, CalendarCheck, Wrench, Clock, Settings as Cog, Search, Menu } from 'lucide-react'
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
import { useCollection } from './lib/store'
import type { Company, Job } from './lib/types'

const NAV = [
  ['/', '대시보드', LayoutDashboard], ['/recommend', '맞춤 추천 공고', Sparkles], ['/jobs', '채용 공고', Briefcase],
  ['/companies', '회사 마스터', Building2], ['/applications', '지원 현황', KanbanSquare], ['/career', '커리어 마스터', UserRound],
  ['/resume', '이력서', FileText], ['/career-desc', '경력기술서', ScrollText], ['/portfolio', '포트폴리오', FolderKanban],
  ['/cover-letters', '자기소개서', PenLine], ['/review', 'HR 서류 평가·첨삭', ClipboardCheck], ['/interview', '면접 준비', MessagesSquare],
  ['/tasks', '일정 및 할 일', CalendarCheck], ['/skills', '스킬 관리', Wrench], ['/batch', '배치 관리', Clock], ['/settings', '환경 설정', Cog],
] as const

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
    <div className="relative w-full max-w-md">
      <Search size={16} className="absolute left-3 top-2.5 text-sub" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="공고·회사 검색"
        className="w-full rounded-lg bg-bg py-2 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-brand-soft" />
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
  return (
    <div className="flex min-h-screen">
      <aside className={`fixed inset-y-0 left-0 z-30 w-56 shrink-0 overflow-y-auto border-r border-line bg-white p-3 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-3 py-4 text-lg font-bold text-brand">Career Workspace</div>
        <nav className="space-y-0.5">
          {NAV.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${isActive ? 'bg-brand-soft text-brand-dark' : 'text-sub hover:bg-bg hover:text-ink'}`}>
              <Icon size={17} />{label}
            </NavLink>))}
        </nav>
      </aside>
      {open && <div className="fixed inset-0 z-20 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-white/90 px-4 py-3 backdrop-blur">
          <button className="cursor-pointer lg:hidden" aria-label="메뉴" onClick={() => setOpen(true)}><Menu size={22} /></button>
          <Search_ />
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">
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
            <Route path="/skills" element={<Placeholder title="스킬 관리" stage="3~5단계" items={['스킬별 프롬프트·버전·모델 설정', '테스트 실행, 토큰·비용 집계']} />} />
            <Route path="/batch" element={<Placeholder title="배치 관리" stage="2단계" items={['GitHub Actions 매일 07:00 KST 공고 수집', '실행 로그, 수집처별 오류, 수동 실행']} />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default function App() { return <HashRouter><Shell /></HashRouter> }
