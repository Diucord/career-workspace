import { useMemo, useState } from 'react'
import { Badge, Btn, Modal, inputCls } from './ui'
import { AskLLM } from './AskLLM'
import { checkAiTell } from '../lib/skills/aiTell'
import { checkStructure } from '../lib/skills/structure'
import { checkOneLine } from '../lib/skills/oneLine'
import { jobText, tokens } from '../lib/skills/jdAnalysis'
import { fillPrompt, REVIEW_PROMPT } from '../lib/skills/prompts'
import { useCollection } from '../lib/store'
import type { Company, Job, Profile, Project, Resume } from '../lib/types'
import type { SkillDef } from '../lib/skills/registry'

// 이력서 점검 + 최적화: 이미 있는 규칙 검사(AI 티·구조·한 줄)와 JD 매칭 순서 제안을 한 화면에 모은다.
export function ResumeCheck({ r, profile, included, md, locked, onReorder, onClose }:
  { r: Resume; profile: Profile; included: Project[]; md: string; locked: boolean; onReorder: (ids: string[]) => void; onClose: () => void }) {
  const jobs = useCollection<Job>('jobs').items
  const companies = useCollection<Company>('companies').items
  const skills = useCollection<SkillDef>('skills').items
  const [jobId, setJobId] = useState(jobs.find((j) => j.company === r.company && j.title === r.jobTitle)?.id ?? '')
  const [ask, setAsk] = useState('')
  const job = jobs.find((j) => j.id === jobId)

  const tell = useMemo(() => checkAiTell(r.summary), [r.summary])
  const tellHigh = tell.findings.filter((f) => f.severity === 'high').length
  const struct = useMemo(() => checkStructure(included, { ...profile, summary: r.summary }), [included, profile, r.summary])
  const noLine = included.filter((p) => !p.oneLine?.trim())
  const lineWarn = included.flatMap((p) => (p.oneLine?.trim() ? checkOneLine(p.oneLine).filter((i) => i.level === 'warn').map((i) => `${p.name}: ${i.message}`) : []))
  const noEvidence = included.filter((p) => !p.achievements.trim() || !/\d/.test(p.achievements))

  const ranked = useMemo(() => {
    if (!job) return []
    const want = new Set(tokens(jobText(job)))
    return included.map((p) => {
      const hay = new Set(tokens([p.name, p.summary, p.contribution, p.problem, p.solution, p.achievements, p.oneWhat, p.techStack.join(' ')].filter(Boolean).join(' ')))
      const words = [...want].filter((w) => hay.has(w))
      return { p, words }
    }).sort((a, b) => b.words.length - a.words.length)
  }, [job, included])
  const reordered = ranked.length > 0 && ranked.some((x, i) => x.p.id !== included[i]?.id)

  const tpl = skills.find((s) => s.key === 'interviewer_review')?.prompt || REVIEW_PROMPT
  const review = fillPrompt(tpl.split('{{EXPERIENCES}}').join(md), { job, company: companies.find((c) => c.name === job?.company), projects: [], includePrivate: true })

  const Sec = ({ t, n, children }: { t: string; n: number; children: React.ReactNode }) => (
    <div className="rounded-2xl border border-line p-4"><div className="mb-2 flex items-center gap-2 font-bold">{t}{n > 0 ? <Badge tone="amber">{n}건</Badge> : <Badge tone="green">이상 없음</Badge>}</div>{children}</div>)
  const L = ({ items }: { items: string[] }) => items.length ? <ul className="space-y-1 text-sm text-sub">{items.slice(0, 8).map((x, i) => <li key={i}>· {x}</li>)}{items.length > 8 && <li>… 외 {items.length - 8}건</li>}</ul> : null

  return (
    <Modal title="이력서 점검 · 최적화" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-sub">이 이력서가 지원 공고와 얼마나 맞는지 규칙으로 점검합니다. 합격 가능성을 계산하지 않으며, 내용의 사실 여부는 판단하지 못합니다.</p>
        <select className={inputCls} value={jobId} onChange={(e) => setJobId(e.target.value)}>
          <option value="">지원 공고 선택 (순서 제안·면접관 검토에 사용)</option>{jobs.map((j) => <option key={j.id} value={j.id}>{j.company} · {j.title}</option>)}</select>

        <Sec t="소개글 AI 티" n={tell.findings.length}>
          <p className="text-sm text-sub">{tell.findings.length ? `의심 표현 ${tell.findings.length}개 (강한 신호 ${tellHigh}개). 이력서 편집 화면의 "AI 티 검사"에서 위치를 확인하세요.` : '걸리는 표현이 없습니다.'}</p></Sec>
        <Sec t="구조 (문제 → 해결 → 성과)" n={struct.warnCount}>
          <L items={[...struct.profile, ...struct.projects.flatMap((c) => c.issues.map((i) => ({ ...i, msg: `${c.project.name}: ${i.msg}` })))].filter((i) => i.level === 'warn').map((i) => i.msg)} /></Sec>
        <Sec t="프로젝트 한 줄" n={noLine.length + lineWarn.length}>
          {noLine.length > 0 && <p className="mb-1 text-sm text-sub">한 줄이 비어 있음: {noLine.map((p) => p.name).join(', ')} (커리어 마스터에서 ①②③ 입력)</p>}
          <L items={lineWarn} /></Sec>
        <Sec t="성과 근거" n={noEvidence.length}>
          {noEvidence.length > 0 && <p className="text-sm text-sub">성과가 없거나 숫자가 없는 프로젝트: {noEvidence.map((p) => p.name).join(', ')}. 실제 값이 없으면 "~ 이후 ~ 증가"처럼 관찰된 사실만 쓰세요.</p>}</Sec>

        <div className="rounded-2xl border border-line p-4">
          <div className="mb-2 font-bold">공고 기준 프로젝트 순서 제안</div>
          {!job ? <p className="text-sm text-sub">공고를 선택하면 공고 단어와 겹치는 정도로 순서를 제안합니다.</p> : (<>
            <ol className="space-y-1 text-sm">{ranked.map((x, i) => <li key={x.p.id} className="flex gap-2"><b className="w-5 text-brand">{i + 1}</b><span className="font-medium">{x.p.name}</span>
              <span className="text-sub">{x.words.length ? x.words.slice(0, 6).join(', ') : '겹치는 단어 없음'}</span></li>)}</ol>
            <div className="mt-3 flex items-center gap-3"><Btn disabled={locked || !reordered} onClick={() => onReorder(ranked.map((x) => x.p.id))}>{reordered ? '이 순서로 적용' : '이미 이 순서입니다'}</Btn>
              <span className="text-xs text-sub">단어 겹침 기준의 참고용 순서입니다. 최종 판단은 직접 하세요.</span></div></>)}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          <Btn kind="primary" disabled={!job} onClick={() => setAsk(review)}>면접관 검토 실행</Btn>
          <Btn disabled={!job} onClick={() => navigator.clipboard.writeText(review)}>면접관 검토 프롬프트 복사</Btn>
        </div>
      </div>
      {ask && <AskLLM title="면접관 검토" prompt={ask} onClose={() => setAsk('')} />}
    </Modal>
  )
}
