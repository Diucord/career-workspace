import type { Education, Employment, Extra, Language, Profile, Project, Resume } from './types'

export interface ResumeView {
  name: string; contact: string[]; summary: string
  careers: { emp: Employment; projects: Project[] }[]; others: Project[]
  edu: Education[]; extras: Extra[]; langs: Language[]; skills: string[]
  company: string; position: string; phone: string; links: string; totalCareer: string
  detail: Project[]
}
const desc = (a: { start: string }, b: { start: string }) => (b.start || '').localeCompare(a.start || '')

export function buildView(r: Resume, profile: Profile, emps: Employment[], projects: Project[], edu: Education[], extras: Extra[], langs: Language[] = []): ResumeView {
  const chosen = r.projectIds.map((id) => projects.find((p) => p.id === id)).filter((p): p is Project => !!p)
  const careers = [...emps].sort(desc).map((emp) => ({ emp, projects: chosen.filter((p) => p.company === emp.company) }))
  const others = chosen.filter((p) => !emps.some((e) => e.company === p.company))
  const skills = [...new Set(chosen.flatMap((p) => p.techStack))]
  return {
    name: profile.name, contact: [profile.email, profile.phone, profile.links].filter(Boolean), summary: r.summary,
    careers, others, edu: r.includeEdu ? edu : [], extras: r.includeExtras ? extras : [], langs: r.includeExtras ? langs : [], skills,
    company: r.company, position: r.jobTitle, phone: profile.phone, links: profile.links, totalCareer: profile.totalCareer ?? '', detail: r.detail ? chosen : [],
  }
}

const per = (s: string, e: string, cur?: boolean) => `${s || '?'} ~ ${cur ? '현재' : e || '?'}`
export { per }

export function toMarkdown(v: ResumeView): string {
  const L: string[] = [`# ${v.name || '(이름 미입력)'}`]
  if (v.contact.length) L.push(v.contact.join(' | '))
  if (v.summary.trim()) L.push('', v.summary.trim())
  const proj = (p: Project) => {
    L.push('', `- **${p.name}** (${per(p.start, p.end)}${p.role ? ', ' + p.role : ''})`)
    if (p.oneLine?.trim()) L.push(`  - ${p.oneLine.trim()}`)
    if (p.summary) L.push(`  - ${p.summary.replace(/\n+/g, ' ')}`)
    if (p.contribution) L.push(`  - 담당: ${p.contribution.replace(/\n+/g, ' ')}`)
    if (p.achievements) L.push(`  - 성과: ${p.achievements.replace(/\n+/g, ' ')}`)
    if (p.techStack.length) L.push(`  - 기술: ${p.techStack.join(', ')}`)
  }
  if (v.careers.length || v.others.length) L.push('', '## 경력')
  for (const c of v.careers) {
    L.push('', `### ${c.emp.company}${c.emp.title ? ' · ' + c.emp.title : ''}`, per(c.emp.start, c.emp.end, c.emp.current))
    if (c.emp.summary) L.push(c.emp.summary)
    c.projects.forEach(proj)
  }
  if (v.others.length) { L.push('', '### 기타 프로젝트'); v.others.forEach(proj) }
  if (v.edu.length) { L.push('', '## 학력'); v.edu.forEach((e) => L.push(`- ${e.school} ${[e.major, e.degree].filter(Boolean).join(' ')} (${per(e.start, e.end)})${e.note ? '\n  ' + e.note.replace(/\n+/g, ' ') : ''}`)) }
  if (v.skills.length) L.push('', '## 스킬', v.skills.join(', '))
  if (v.langs.length) { L.push('', '## 어학'); v.langs.forEach((x) => L.push(`- ${x.lang} ${x.exam}${x.score ? ' ' + x.score : ''}${x.date ? ' (' + x.date + ')' : ''}`)) }
  if (v.extras.length) { L.push('', '## 수상·자격·교육'); v.extras.forEach((x) => L.push(`- [${x.kind}] ${x.title}${x.org ? ' / ' + x.org : ''}${x.date ? ' (' + x.date + ')' : ''}`)) }
  return L.join('\n')
}
