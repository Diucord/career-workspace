import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowUp, ArrowDown, Printer, Download, Lock, Copy, ShieldCheck, ListChecks } from 'lucide-react'
import { Badge, Btn, Card, Empty, Modal, inputCls, today } from '../components/ui'
import { ResumePaper } from '../components/ResumePaper'
import { MiniMarkdown } from '../components/MiniMarkdown'
import { ResumeCheck } from '../components/ResumeCheck'
import { AiTellReport } from '../components/AiTellReport'
import { buildView, toMarkdown } from '../lib/resume'
import { checkStructure } from '../lib/skills/structure'
import { useCollection, useDoc } from '../lib/store'
import type { Company, Education, Employment, Extra, Job, Language, Profile, Project, Resume } from '../lib/types'

export default function ResumeEditor() {
  const { id } = useParams(); const nav = useNavigate()
  const resumes = useCollection<Resume>('resumes')
  const r = resumes.items.find((x) => x.id === id)
  const [profile] = useDoc<Profile>('profile', { name: '', email: '', phone: '', links: '', summary: '' })
  const emps = useCollection<Employment>('employments').items
  const projects = useCollection<Project>('projects').items
  const edu = useCollection<Education>('education').items
  const extras = useCollection<Extra>('extras').items
  const langs = useCollection<Language>('languages').items
  const companies = useCollection<Company>('companies').items
  const jobs = useCollection<Job>('jobs').items
  const [tell, setTell] = useState(false)
  const [check, setCheck] = useState(false)

  const view = useMemo(() => r ? buildView(r, profile, emps, projects, edu, extras, langs) : null, [r, profile, emps, projects, edu, extras, langs])
  if (!r || !view) return <Empty>이력서를 찾을 수 없습니다. <Link to="/resume" className="font-semibold text-brand">목록으로</Link></Empty>

  const locked = r.status === '제출 완료'
  const set = (patch: Partial<Resume>) => !locked && resumes.update(r.id, { ...patch, updatedAt: today() })
  const md = toMarkdown(view)
  const issues = checkStructure(projects.filter((p) => r.projectIds.includes(p.id)), { ...profile, summary: r.summary }).warnCount

  const included = r.projectIds.map((pid) => projects.find((p) => p.id === pid)).filter((p): p is Project => !!p)
  const excluded = projects.filter((p) => !r.projectIds.includes(p.id))
  const move = (i: number, d: number) => { const a = [...r.projectIds]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; set({ projectIds: a }) }
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([locked ? r.snapshot : md], { type: 'text/markdown' })); a.download = `${r.title}.md`; a.click() }
  const finalize = () => {
    if (!confirm('제출 완료로 확정하면 이 이력서는 현재 내용으로 고정되어 더 이상 수정·삭제할 수 없어요. 계속할까요?')) return
    resumes.update(r.id, { status: '제출 완료', snapshot: md, updatedAt: today() })
  }
  const Lab = ({ children }: { children: React.ReactNode }) => <div className="mb-2 text-[13px] font-bold text-sub">{children}</div>

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-center gap-3">
        <button className="flex cursor-pointer items-center gap-1 text-sm font-semibold text-sub hover:text-ink" onClick={() => nav('/resume')}><ArrowLeft size={16} />이력서 목록</button>
        <Badge tone={r.status === '제출 완료' ? 'green' : r.status === '작성 완료' ? 'blue' : 'amber'}>{r.status}</Badge>
        {locked && <span className="flex items-center gap-1 text-sm text-sub"><Lock size={14} />제출본은 수정할 수 없어요</span>}
        <div className="ml-auto flex flex-wrap gap-2">
          <Btn onClick={() => resumes.add({ ...r, title: r.title + ' (복사)', status: '작성 중', snapshot: '', updatedAt: today() })}><Copy size={15} />복제</Btn>
          <Btn onClick={() => setCheck(true)}><ListChecks size={15} />점검·최적화</Btn>
          <Btn onClick={download}><Download size={15} />다운로드</Btn>
          <Btn onClick={() => window.print()}><Printer size={15} />인쇄 / PDF</Btn>
          {!locked && <Btn kind="primary" onClick={finalize}><ShieldCheck size={15} />제출 완료로 확정</Btn>}
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[400px_1fr]">
        <div className="no-print space-y-5">
          <Card className="space-y-4">
            <div><Lab>이력서 제목</Lab><input className={inputCls} disabled={locked} value={r.title} onChange={(e) => set({ title: e.target.value })} /></div>
            <div><Lab>지원 회사</Lab>
              <input className={inputCls} disabled={locked} list="co" placeholder="비워 두면 마스터 이력서" value={r.company} onChange={(e) => set({ company: e.target.value })} />
              <datalist id="co">{companies.map((c) => <option key={c.id} value={c.name} />)}</datalist></div>
            <div><Lab>지원 직무</Lab>
              <input className={inputCls} disabled={locked} list="jt" value={r.jobTitle} onChange={(e) => set({ jobTitle: e.target.value })} />
              <datalist id="jt">{jobs.filter((j) => !r.company || j.company === r.company).map((j) => <option key={j.id} value={j.title} />)}</datalist></div>
            <div><Lab>상태</Lab>
              <select className={inputCls} disabled={locked} value={r.status} onChange={(e) => set({ status: e.target.value as Resume['status'] })}>
                <option>작성 중</option><option>작성 완료</option>{locked && <option>제출 완료</option>}</select></div>
          </Card>

          <Card>
            <div className="mb-2 flex items-center justify-between"><Lab>간단 소개글</Lab>
              {!locked && <button className="cursor-pointer text-xs font-semibold text-brand" onClick={() => set({ summary: profile.summary })}>마스터 요약 불러오기</button>}</div>
            <textarea className={inputCls} rows={7} disabled={locked} value={r.summary} onChange={(e) => set({ summary: e.target.value })} placeholder="나는 어떤 문제를 푸는 사람인지, 그걸 증명하는 경험 2개, 이 회사에서 낼 임팩트를 5~10줄로" />
            <div className="mt-2 flex items-center justify-between text-xs text-sub"><span>{r.summary.length}자</span>
              <button className="cursor-pointer font-semibold text-brand" onClick={() => setTell(true)}>AI 티 검사</button></div>
          </Card>

          <Card>
            <Lab>포함할 프로젝트 · 순서 ({included.length}/{projects.length})</Lab>
            {projects.length === 0 && <p className="text-sm text-sub">커리어 마스터에 프로젝트를 먼저 입력하세요.</p>}
            <div className="space-y-1.5">
              {included.map((p, i) => (
                <div key={p.id} className="flex items-center gap-2 rounded-xl bg-bg px-3 py-2.5 text-sm">
                  <input type="checkbox" checked disabled={locked} onChange={() => set({ projectIds: r.projectIds.filter((x) => x !== p.id) })} />
                  <span className="min-w-0 flex-1 truncate font-medium">{p.name}{!p.isPublic && <span className="ml-1 text-xs text-amber-600">비공개</span>}</span>
                  {!locked && <><button className="cursor-pointer text-sub hover:text-ink" onClick={() => move(i, -1)} aria-label="위로"><ArrowUp size={15} /></button>
                    <button className="cursor-pointer text-sub hover:text-ink" onClick={() => move(i, 1)} aria-label="아래로"><ArrowDown size={15} /></button></>}
                </div>))}
              {excluded.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-sub hover:bg-bg">
                  <input type="checkbox" checked={false} disabled={locked} onChange={() => set({ projectIds: [...r.projectIds, p.id] })} />
                  <span className="truncate">{p.name}</span></label>))}
            </div>
            <p className="mt-3 text-xs text-sub">공고에서 강조하는 문제와 가까운 프로젝트를 위로 올리세요.</p>
          </Card>

          <Card className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" disabled={locked} checked={r.includeEdu} onChange={(e) => set({ includeEdu: e.target.checked })} />학력 포함</label>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" disabled={locked} checked={r.includeExtras} onChange={(e) => set({ includeExtras: e.target.checked })} />수상·자격·교육·어학 포함</label>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" disabled={locked} checked={!!r.detail} onChange={(e) => set({ detail: e.target.checked })} />프로젝트 상세 포함 (경력기술서)</label>
            <div><Lab>글자 크기 {r.fontSize}px</Lab>
              <input type="range" min={12} max={18} step={1} className="w-full" disabled={locked} value={r.fontSize} onChange={(e) => set({ fontSize: Number(e.target.value) })} />
              <div className="flex justify-between text-xs text-sub"><span>작게</span><span>크게</span></div></div>
          </Card>
          <p className="text-xs text-sub">{issues > 0 ? <>구조 점검에서 보완할 항목 {issues}건이 있어요. <Link to="/skills" className="font-semibold text-brand">스킬 관리에서 보기</Link></> : '구조 점검: 비어 있는 칸이 없어요.'}</p>
        </div>

        <div>{locked ? <article className="print-area rounded-2xl border border-line bg-white p-10 md:p-14" style={{ fontSize: r.fontSize, lineHeight: 1.7 }}><MiniMarkdown text={r.snapshot} /></article> : <ResumePaper v={view} fontSize={r.fontSize} />}</div>
      </div>
      {check && <ResumeCheck r={r} profile={profile} included={included} md={md} locked={locked} onReorder={(ids) => set({ projectIds: [...ids, ...r.projectIds.filter((x) => !ids.includes(x))] })} onClose={() => setCheck(false)} />}
      {tell && <Modal title="AI 티 검사 - 소개글" onClose={() => setTell(false)}><AiTellReport text={r.summary} /></Modal>}
    </div>
  )
}
