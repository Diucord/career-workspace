import type { ResumeView } from '../lib/resume'
import { per } from '../lib/resume'

// 원티드 이력서 느낌의 미리보기. 글자 크기(px)에 비례해 제목·본문이 함께 커진다.
export function ResumePaper({ v, fontSize }: { v: ResumeView; fontSize: number }) {
  const H = ({ children }: { children: React.ReactNode }) => (
    <h2 className="mb-4 mt-10 border-t border-line pt-6 font-bold" style={{ fontSize: '1.2em' }}>{children}</h2>)
  return (
    <article className="print-area rounded-2xl border border-line bg-white p-10 md:p-14" style={{ fontSize, lineHeight: 1.7 }}>
      <h1 className="font-extrabold tracking-tight" style={{ fontSize: '2em', lineHeight: 1.25 }}>{v.name || '이름을 입력하세요'}</h1>
      {v.contact.length > 0 && <div className="mt-2 text-[#667085]" style={{ fontSize: '0.92em' }}>{v.contact.join('  ·  ')}</div>}
      {v.summary.trim() && <p className="mt-7 whitespace-pre-wrap">{v.summary}</p>}

      {(v.careers.length > 0 || v.others.length > 0) && <H>경력</H>}
      {v.careers.map(({ emp, projects }) => (
        <section key={emp.id} className="mb-7 grid gap-x-8 md:grid-cols-[170px_1fr]">
          <div className="text-[#667085]" style={{ fontSize: '0.92em' }}>{per(emp.start, emp.end, emp.current)}</div>
          <div>
            <div className="font-bold" style={{ fontSize: '1.08em' }}>{emp.company}</div>
            {emp.title && <div className="text-[#667085]" style={{ fontSize: '0.95em' }}>{emp.title}</div>}
            {emp.summary && <p className="mt-2 whitespace-pre-wrap">{emp.summary}</p>}
            {projects.map((p) => <ProjectBlock key={p.id} p={p} />)}
          </div>
        </section>))}
      {v.others.length > 0 && (
        <section className="mb-7 grid gap-x-8 md:grid-cols-[170px_1fr]">
          <div className="text-[#667085]" style={{ fontSize: '0.92em' }}>기타</div>
          <div>{v.others.map((p) => <ProjectBlock key={p.id} p={p} />)}</div>
        </section>)}

      {v.edu.length > 0 && <><H>학력</H>{v.edu.map((e) => (
        <div key={e.id} className="mb-3 grid gap-x-8 md:grid-cols-[170px_1fr]">
          <div className="text-[#667085]" style={{ fontSize: '0.92em' }}>{e.start || e.end ? per(e.start, e.end) : ''}</div>
          <div><b>{e.school}</b> <span className="text-[#667085]">{[e.major, e.degree].filter(Boolean).join(' · ')}</span>{e.note && <p className="mt-1 whitespace-pre-line" style={{ fontSize: '0.96em' }}>{e.note}</p>}</div>
        </div>))}</>}

      {v.skills.length > 0 && <><H>스킬</H><div className="flex flex-wrap gap-2">{v.skills.map((s) => (
        <span key={s} className="rounded-full bg-bg px-3 py-1 font-medium" style={{ fontSize: '0.88em' }}>{s}</span>))}</div></>}

      {v.langs.length > 0 && <><H>어학</H>{v.langs.map((x) => (
        <div key={x.id} className="mb-2 grid gap-x-8 md:grid-cols-[170px_1fr]">
          <div className="text-[#667085]" style={{ fontSize: '0.92em' }}>{x.date}</div>
          <div><b>{x.exam}</b> {x.score && <b>{x.score}</b>} <span className="text-[#667085]">{x.lang}</span></div>
        </div>))}</>}

      {v.extras.length > 0 && <><H>수상·자격·교육</H>{v.extras.map((x) => (
        <div key={x.id} className="mb-2 grid gap-x-8 md:grid-cols-[170px_1fr]">
          <div className="text-[#667085]" style={{ fontSize: '0.92em' }}>{x.date}</div>
          <div><b>{x.title}</b> <span className="text-[#667085]">{[x.kind, x.org].filter(Boolean).join(' · ')}</span></div>
        </div>))}</>}
    </article>
  )
}

const oneLineOf = (p: import('../lib/types').Project) => p.oneLine?.trim() || ''
function ProjectBlock({ p }: { p: import('../lib/types').Project }) {
  return (
    <div className="mt-5">
      <div className="font-semibold">{p.name} <span className="font-normal text-[#667085]" style={{ fontSize: '0.88em' }}>{per(p.start, p.end)}{p.role ? ` · ${p.role}` : ''}</span></div>
      {oneLineOf(p) && <p className="mt-1.5 font-medium" style={{ fontSize: '0.96em' }}>{oneLineOf(p)}</p>}
      <ul className="mt-1.5 list-disc space-y-1 pl-5 whitespace-pre-line" style={{ fontSize: '0.96em' }}>
        {p.summary && <li>{p.summary}</li>}
        {p.contribution && <li><b>담당</b> {p.contribution}</li>}
        {p.achievements && <li><b>성과</b> {p.achievements}</li>}
        {p.techStack.length > 0 && <li className="text-[#667085]">{p.techStack.join(', ')}</li>}
      </ul>
    </div>
  )
}
