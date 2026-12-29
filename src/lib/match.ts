import type { Project } from './types'

const norm = (s: string) => s.toLowerCase().replace(/[\s._-]/g, '')

export function myTechs(projects: Project[]): Map<string, string> {
  const m = new Map<string, string>()
  for (const p of projects) for (const t of p.techStack) m.set(norm(t), t)
  return m
}

// 규칙 기반 기술 스택 일치율. 합격 확률이 아니라, 공고 요구 기술 중 내 프로젝트에 등록된 기술의 비율이다.
export function techMatch(job: { techStack: string[] }, projects: Project[]) {
  const mine = myTechs(projects)
  const matched: string[] = [], missing: string[] = []
  for (const t of job.techStack) (mine.has(norm(t)) ? matched : missing).push(t)
  const score = job.techStack.length ? Math.round((matched.length / job.techStack.length) * 100) : null
  return { score, matched, missing }
}
