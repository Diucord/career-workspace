import type { ResumeView } from '../lib/resume'
import { per } from '../lib/resume'
import { Rich } from './Rich'

// 기업 제출용 표 양식 이력서. 글자 크기(px)에 비례해 제목·본문이 함께 커진다.
const dot = (s: string) => (s || '').replace(/-/g, '.')
const span = (s: string, e: string, cur?: boolean) => (!s && !e && !cur) ? '' : `${dot(s) || '?'} - ${cur ? '재직중' : dot(e) || '?'}`
const TH = 'border border-[#98a2b3] bg-[#f2f4f7] px-3 py-2 text-center font-bold'
const TD = 'border border-[#98a2b3] px-3 py-2 text-center align-middle'
const BOX = 'border border-t-0 border-[#98a2b3] px-4 py-3'

export function ResumePaper({ v, fontSize }: { v: ResumeView; fontSize: number }) {
  const H = ({ children }: { children: React.ReactNode }) => (
    <h2 className="mb-3 mt-10 border-b-2 border-ink pb-1.5 font-extrabold" style={{ fontSize: '1.2em' }}>{children}</h2>)
  const main = v.careers.filter(({ emp }) => emp.kind !== '사외 경력')
  const outer = v.careers.filter(({ emp }) => emp.kind === '사외 경력')
  const awards = v.extras.filter((x) => x.kind === '수상')
  const trainings = v.extras.filter((x) => x.kind === '교육')
  const rest = v.extras.filter((x) => x.kind !== '수상' && x.kind !== '교육')
  const body = (emp: { summary: string }, projects: import('../lib/types').Project[]) => emp.summary.trim()
    ? <Rich text={emp.summary} />
    : <div>{projects.map((p) => <ProjectBlock key={p.id} p={p} />)}</div>
  return (
    <article className="print-area rounded-2xl border border-line bg-white p-10 md:p-14" style={{ fontSize, lineHeight: 1.65 }}>
      <h1 className="font-extrabold tracking-tight" style={{ fontSize: '1.7em', lineHeight: 1.3 }}>
        [{v.company || '회사명'}] 지원자 {v.name || '이름'} ① 이력서</h1>

      <H>지원 포지션</H>
      <div className="font-semibold">{v.position || '지원 포지션을 입력하세요'}</div>
      {v.summary.trim() && <p className="mt-3 whitespace-pre-wrap text-[#475467]">{v.summary}</p>}

      <H>기본 정보</H>
      <table className="w-full border-collapse">
        <tbody>
          <tr><th className={TH + ' w-[22%]'}>성 명(영문명)</th><td className={TD}>{v.name}</td><th className={TH + ' w-[16%]'}>연락처</th><td className={TD}>{v.phone}</td></tr>
          <tr><th className={TH}>총 경력</th><td className={TD}>{v.totalCareer}</td><th className={TH}>포트폴리오</th><td className={TD + ' whitespace-pre-line'}>{v.links}</td></tr>
          <tr><th className={TH}>학력</th><td className={TD + ' text-left'} colSpan={3}>
            {v.edu.length ? v.edu.map((e) => (
              <div key={e.id}>{[e.school, e.major, e.degree].filter(Boolean).join(' ')}{e.end ? ` (${dot(e.end)} ${/졸업/.test(e.note ?? '') ? '' : '졸업'})` : ''}
                {e.note && <div className="mt-1 whitespace-pre-line text-[#475467]" style={{ fontSize: '0.92em' }}>{e.note}</div>}</div>)) : ''}
          </td></tr>
        </tbody>
      </table>

      {main.length > 0 && <H>경력 사항</H>}
      {main.map(({ emp, projects }) => (
        <section key={emp.id} className="mb-8">
          <table className="w-full border-collapse"><thead><tr>
            <th className={TH}>회사명</th><th className={TH}>부서명 / 직책</th><th className={TH}>기간</th><th className={TH}>연봉</th></tr></thead>
            <tbody><tr>
              <td className={TD + ' whitespace-nowrap font-semibold'}>{emp.corp || emp.company}</td>
              <td className={TD}>{[emp.dept, emp.title].filter(Boolean).join(' / ')}</td>
              <td className={TD + ' whitespace-nowrap'}>{span(emp.start, emp.end, emp.current)}</td>
              <td className={TD}>{emp.salary}</td></tr></tbody></table>
          <div className={BOX + ' !border-t-0'}>
            <div className="mb-1 font-bold text-brand">주요 업무</div>
            {body(emp, projects)}
          </div>
          {emp.leaveReason && <div className={BOX}><span className="font-bold">퇴사 사유</span><div className="mt-1">{emp.leaveReason}</div></div>}
        </section>))}

      {outer.length > 0 && <H>사외 경력</H>}
      {outer.map(({ emp, projects }) => (
        <section key={emp.id} className="mb-8">
          <table className="w-full border-collapse"><thead><tr>
            <th className={TH}>기관명</th><th className={TH}>부서명 / 직책</th><th className={TH}>기간</th></tr></thead>
            <tbody><tr>
              <td className={TD + ' whitespace-nowrap font-semibold'}>{emp.corp || emp.company}</td>
              <td className={TD}>{[emp.dept, emp.title].filter(Boolean).join(' / ')}</td>
              <td className={TD + ' whitespace-nowrap'}>{span(emp.start, emp.end, emp.current)}</td></tr></tbody></table>
          <div className={BOX + ' !border-t-0'}><div className="mb-1 font-bold text-brand">주요 업무</div>{body(emp, projects)}</div>
        </section>))}

      {trainings.length > 0 && <H>교육 이수</H>}
      {trainings.map((x) => (
        <section key={x.id} className="mb-8">
          <table className="w-full border-collapse"><thead><tr>
            <th className={TH}>교육명</th><th className={TH}>교육 기관</th><th className={TH}>기간</th></tr></thead>
            <tbody><tr><td className={TD + ' font-semibold'}>{x.title}</td><td className={TD}>{x.org}</td><td className={TD}>{x.period || dot(x.date)}</td></tr></tbody></table>
          {x.description.trim() && <div className={BOX + ' !border-t-0'}><Rich text={x.description} /></div>}
        </section>))}

      {awards.length > 0 && <H>수상 경력</H>}
      {awards.map((x, i) => (
        <section key={x.id} className="mb-8">
          <div className="mb-1 font-bold">{['①', '②', '③', '④', '⑤', '⑥'][i] ?? i + 1} 수상 내역</div>
          <table className="w-full border-collapse"><thead><tr>
            <th className={TH}>대회명</th><th className={TH}>수상명</th><th className={TH}>소속</th><th className={TH}>수상일자</th><th className={TH}>주최·주관</th></tr></thead>
            <tbody><tr>
              <td className={TD + ' font-semibold'}>{x.title}</td><td className={TD}>{x.award}</td><td className={TD}>{x.affiliation}</td>
              <td className={TD}>{dot(x.date)}</td><td className={TD + ' whitespace-pre-line'}>{x.host ?? x.org}</td></tr></tbody></table>
          {x.description.trim() && <div className={BOX + ' !border-t-0'}><div className="mb-1 font-bold text-brand">주요 수행 내용 및 성과</div><Rich text={x.description} /></div>}
        </section>))}

      {v.detail.length > 0 && <><H>프로젝트 상세</H>{v.detail.map((p, i) => <ProjectDetail key={p.id} p={p} n={i} />)}</>}

      {v.langs.length > 0 && <><H>어학</H>{v.langs.map((x) => (
        <div key={x.id} className="mb-1.5 grid gap-x-8 md:grid-cols-[170px_1fr]">
          <div className="text-[#667085]" style={{ fontSize: '0.92em' }}>{dot(x.date)}</div>
          <div><b>{x.exam}</b> {x.score && <b>{x.score}</b>} <span className="text-[#667085]">{x.lang}</span></div>
        </div>))}</>}

      {rest.length > 0 && <><H>기타</H>{rest.map((x) => (
        <div key={x.id} className="mb-1.5"><b>{x.title}</b> <span className="text-[#667085]">{[x.kind, x.org, dot(x.date)].filter(Boolean).join(' · ')}</span>
          {x.description && <div className="text-[#475467]" style={{ fontSize: '0.94em' }}>{x.description}</div>}</div>))}</>}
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

const CIRC = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬']
const SIDE = 'w-[110px] border border-[#98a2b3] bg-[#f2f4f7] px-3 py-2 text-center align-middle font-bold'
const CELL = 'border border-[#98a2b3] px-4 py-3 align-top'
const BAR = 'border border-[#98a2b3] bg-[#f2f4f7] px-3 py-2 text-center font-bold'
const paras = (t: string) => t.split(/\n{2,}|\n/).map((x) => x.trim()).filter(Boolean)

// 경력기술서 양식의 프로젝트 상세 표: 개요 · 기술 스택 · 담당 범위 · 핵심 성과 · 주요 업무 및 기술적 기여
export function ProjectDetail({ p, n }: { p: import('../lib/types').Project; n: number }) {
  const period = p.start || p.end ? `${dot(p.start) || '?'} - ${dot(p.end) || '진행중'}` : ''
  return (
    <section className="mb-10 break-inside-avoid-page">
      <table className="w-full table-fixed border-collapse"><tbody>
        <tr><td className="border border-[#98a2b3] bg-[#1d2433] px-4 py-3 text-center font-bold text-white" colSpan={4}>
          {n >= 0 && `${CIRC[n] ?? n + 1} `}{p.name}{p.subtitle && <div className="mt-0.5">{p.subtitle}</div>}</td></tr>
        <tr>
          <th className={SIDE}>진행 기간</th><td className={TD}>{period}</td>
          <th className={SIDE}>소속·발주</th><td className={TD + ' whitespace-pre-line'}>{p.client ?? p.company}</td>
        </tr>
        {p.summary.trim() && <tr><th className={SIDE}>프로젝트 개요</th><td className={CELL} colSpan={3}>{paras(p.summary).map((x, i) => <p key={i} className={i ? 'mt-2' : ''}>{x}</p>)}</td></tr>}
        {(p.stackDetail?.trim() || p.techStack.length > 0) && <tr><th className={SIDE}>기술 스택 및 환경</th><td className={CELL} colSpan={3}>
          {p.stackDetail?.trim() ? <Rich text={p.stackDetail} /> : <p>{p.techStack.join(' · ')}</p>}</td></tr>}
        {(p.contribution.trim() || p.coreSkills?.trim()) && <tr><th className={SIDE}>담당 범위</th><td className={CELL} colSpan={3}>
          {paras(p.contribution).map((x, i) => <p key={i} className={i ? 'mt-2' : ''}>{x}</p>)}
          {p.coreSkills?.trim() && <p className="mt-3"><b>핵심 기술 역량</b>: {p.coreSkills}</p>}</td></tr>}
        {(p.artifacts?.length ?? 0) > 0 && <tr><th className={SIDE}>산출물</th><td className={CELL} colSpan={3}>
          {p.artifacts!.map((a) => <div key={a.id}>• {a.kind === 'link' ? <a className="text-brand underline" href={a.url} target="_blank" rel="noreferrer">{a.name}</a> : a.name}</div>)}</td></tr>}
        {p.achievements.trim() && <><tr><td className={BAR} colSpan={4}>핵심 성과 (Key Results)</td></tr>
          <tr><td className={CELL} colSpan={4}><Rich text={p.achievements} /></td></tr></>}
        {p.contributions?.trim() && <><tr><td className={BAR} colSpan={4}>주요 업무 및 기술적 기여 (Core Contributions)</td></tr>
          <tr><td className={CELL} colSpan={4}><Rich text={p.contributions} /></td></tr></>}
      </tbody></table>
    </section>
  )
}
