import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Printer, Copy, Save, Lock, Trash2, RefreshCw, Pencil, Download } from 'lucide-react'
import { PageHeader, Card, Badge, Btn, Empty, Modal, inputCls, today } from '../components/ui'
import { checkStructure } from '../lib/skills/structure'
import { MiniMarkdown } from '../components/MiniMarkdown'
import { useCollection, useDoc } from '../lib/store'
import type { DocItem, Education, Employment, Extra, Profile, Project } from '../lib/types'
import { SectionTitle } from '../components/SectionTitle'

const STATUSES = ['초안', '검토 중', '보완 필요', '최종 검토 완료', '제출 완료']
const per = (s: string, e: string, cur?: boolean) => `${s || '?'} ~ ${cur ? '현재' : e || '?'}`

function build(kind: 'resume' | 'career-desc', profile: Profile, emps: Employment[], projects: Project[], edu: Education[], extras: Extra[]) {
  const L: string[] = []
  L.push(`# ${profile.name || '(이름 미입력)'}`)
  const contact = [profile.email, profile.phone, profile.links].filter(Boolean).join(' | ')
  if (contact) L.push(contact)
  if (profile.summary) L.push('', profile.summary)

  const byCompany = (c: string) => projects.filter((p) => p.company === c)
  const orphan = projects.filter((p) => !emps.some((e) => e.company === p.company))

  if (kind === 'resume') {
    L.push('', '## 경력')
    for (const e of emps) {
      L.push('', `### ${e.company} · ${e.title}`.trim(), `${per(e.start, e.end, e.current)}`)
      if (e.summary) L.push(e.summary)
      for (const p of byCompany(e.company)) {
        L.push('', `- **${p.name}** (${per(p.start, p.end)}${p.role ? ', ' + p.role : ''})`)
        if (p.summary) L.push(`  - ${p.summary}`)
        if (p.contribution) L.push(`  - 담당: ${p.contribution.replace(/\n+/g, ' ')}`)
        if (p.techStack.length) L.push(`  - 기술: ${p.techStack.join(', ')}`)
      }
    }
  } else {
    L.push('', '## 경력기술서')
    for (const e of emps) {
      L.push('', `## ${e.company} · ${e.title}`.trim(), per(e.start, e.end, e.current))
      for (const p of byCompany(e.company)) pushProject(L, p)
    }
  }
  if (orphan.length) {
    L.push('', '## 기타 프로젝트')
    for (const p of orphan) kind === 'resume'
      ? L.push('', `- **${p.name}** (${per(p.start, p.end)}${p.role ? ', ' + p.role : ''})`, ...(p.summary ? [`  - ${p.summary}`] : []), ...(p.techStack.length ? [`  - 기술: ${p.techStack.join(', ')}`] : []))
      : pushProject(L, p)
  }
  if (edu.length) { L.push('', '## 학력'); for (const e of edu) L.push(`- ${e.school} ${[e.major, e.degree].filter(Boolean).join(' ')} (${per(e.start, e.end)})${e.note ? '\n  ' + e.note.replace(/\n+/g, ' ') : ''}`) }
  if (extras.length) { L.push('', '## 수상·자격·교육'); for (const x of extras) L.push(`- [${x.kind}] ${x.title}${x.org ? ' / ' + x.org : ''}${x.date ? ' (' + x.date + ')' : ''}`) }
  return L.join('\n')
}
function pushProject(L: string[], p: Project) {
  L.push('', `### ${p.name}`, `${per(p.start, p.end)}${p.role ? ' · ' + p.role : ''}`)
  const sec = (h: string, t: string) => t && L.push('', `**${h}**`, t)
  sec('프로젝트 개요', p.summary); sec('담당 역할 및 기여', p.contribution); sec('기술적 문제', p.problem)
  sec('설계·구현 및 의사결정', p.solution); sec('성과', p.achievements); sec('레슨런', p.lesson ?? '')
  if (p.techStack.length) L.push('', `**사용 기술**: ${p.techStack.join(', ')}`)
  sec('증빙', p.evidence)
}

export default function Documents({ kind }: { kind: 'resume' | 'career-desc' }) {
  const [profile] = useDoc<Profile>('profile', { name: '', email: '', phone: '', links: '', summary: '' })
  const { items: emps } = useCollection<Employment>('employments')
  const { items: projects } = useCollection<Project>('projects')
  const { items: edu } = useCollection<Education>('education')
  const { items: extras } = useCollection<Extra>('extras')
  const docs = useCollection<DocItem>('documents')
  const [excluded, setExcluded] = useState<Set<string>>(new Set())
  const [company, setCompany] = useState('')
  const [onlyPublic, setOnlyPublic] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  const [opened, setOpened] = useState<DocItem | null>(null)

  const label = kind === 'resume' ? '이력서' : '경력기술서'
  const chosen = projects.filter((p) => !excluded.has(p.id) && (!onlyPublic || p.isPublic))
  const md = useMemo(() => build(kind, profile, [...emps].sort((a, b) => (b.start || '').localeCompare(a.start || '')),
    [...chosen].sort((a, b) => (b.start || '').localeCompare(a.start || '')), edu, extras), [kind, profile, emps, chosen, edu, extras])
  const text = draft ?? md
  const structure = useMemo(() => checkStructure(projects, profile), [projects, profile])
  const download = (name: string, body: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/markdown' })); a.download = name; a.click() }
  const mine = docs.items.filter((d) => d.kind === kind)
  const empty = !emps.length && !projects.length

  return (
    <div>
      <PageHeader title={label} desc="커리어 마스터에서 자동 구성합니다. 기업별로 포함할 프로젝트를 고르고 스냅샷으로 저장하세요."
        actions={<><Btn onClick={() => setDraft(null)}><RefreshCw size={15} />마스터에서 다시 생성</Btn>
          <Btn onClick={() => setDraft(draft ?? md)}><Pencil size={15} />직접 편집</Btn>
          <Btn onClick={() => navigator.clipboard.writeText(text)}><Copy size={15} />복사</Btn>
          <Btn onClick={() => download(`${label}${company ? '-' + company : ''}.md`, text)}><Download size={15} />다운로드</Btn>
          <Btn onClick={() => window.print()}><Printer size={15} />인쇄 / PDF</Btn></>} />
      {empty ? <Empty>커리어 마스터에 재직 정보와 프로젝트를 먼저 입력하세요.<br /><Link to="/career" className="mt-3 inline-block font-semibold text-brand">커리어 마스터에서 입력하기 →</Link></Empty> : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <div className="no-print space-y-5">
            <Card>
              <div className="mb-2 text-sm font-semibold">포함할 프로젝트</div>
              {projects.map((p) => (
                <label key={p.id} className="flex items-start gap-2 py-1 text-sm">
                  <input type="checkbox" className="mt-1" checked={!excluded.has(p.id)}
                    onChange={() => setExcluded((s) => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n })} />
                  <span>{p.name}{!p.isPublic && <Badge tone="amber">비공개</Badge>}</span>
                </label>
              ))}
              <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyPublic} onChange={(e) => setOnlyPublic(e.target.checked)} />공개 가능 프로젝트만</label>
            </Card>
            <Card>
              <div className="mb-1 text-sm font-semibold">구조 점검</div>
              <p className="text-sm text-sub">{structure.warnCount === 0 ? '문제·해결·성과 구조에서 비어 있는 칸이 없습니다.' : `보완이 필요한 항목 ${structure.warnCount}건`}</p>
              <Link to="/skills" className="mt-2 inline-block text-sm font-semibold text-brand">자세히 보기 →</Link>
            </Card>
            <Card>
              <div className="mb-2 text-sm font-semibold">스냅샷 저장</div>
              <input className={inputCls} placeholder="대상 기업 (선택)" value={company} onChange={(e) => setCompany(e.target.value)} />
              <Btn kind="primary" className="mt-2 w-full justify-center" onClick={() => {
                docs.add({ kind, title: `${label}${company ? ' - ' + company : ' (마스터)'}`, company, status: '초안', content: text, createdAt: today() })
              }}><Save size={15} />저장</Btn>
            </Card>
          </div>
          <Card className="print-area">
            {draft !== null ? <>
              <div className="no-print mb-2 text-xs text-sub">편집 중 — "마스터에서 다시 생성"을 누르면 편집 내용이 사라집니다.</div>
              <textarea className={inputCls + ' min-h-[480px] font-mono'} value={draft} onChange={(e) => setDraft(e.target.value)} />
            </> : <MiniMarkdown text={md} />}
          </Card>
        </div>
      )}
      <SectionTitle className="no-print mt-12">저장된 {label}</SectionTitle>
      <div className="no-print space-y-2">
        {mine.length === 0 ? <Empty>저장된 문서가 없습니다.</Empty> : mine.map((d) => {
          const locked = d.status === '제출 완료'
          return (
            <Card key={d.id} className="!py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><b>{d.title}</b> <span className="text-xs text-sub">{d.createdAt}</span> {locked && <Badge tone="green"><Lock size={11} className="inline" /> 제출본(변경 불가)</Badge>}</div>
                <div className="flex gap-2">
                  <select className={inputCls + ' !w-36 !py-1'} disabled={locked} value={d.status} onChange={(e) => {
                    if (e.target.value === '제출 완료' && !confirm('제출 완료로 확정하면 이 문서는 더 이상 수정·삭제할 수 없습니다.')) return
                    docs.update(d.id, { status: e.target.value })
                  }}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
                  <Btn onClick={() => setOpened(d)}>{locked ? '열기' : '열기·편집'}</Btn>
                  <Btn onClick={() => navigator.clipboard.writeText(d.content)}><Copy size={14} /></Btn>
                  {!locked && <Btn kind="danger" onClick={() => { if (confirm('삭제할까요?')) docs.remove(d.id) }}><Trash2 size={14} /></Btn>}
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      {opened && (() => { const d = docs.items.find((x) => x.id === opened.id)!; const locked = d.status === '제출 완료'; return (
        <Modal title={d.title} onClose={() => setOpened(null)}>
          {locked && <p className="mb-2 text-sm text-sub">제출 완료된 스냅샷은 수정할 수 없습니다.</p>}
          <textarea className={inputCls + ' min-h-[420px] font-mono'} readOnly={locked} value={d.content} onChange={(e) => docs.update(d.id, { content: e.target.value })} />
        </Modal>) })()}
    </div>
  )
}
