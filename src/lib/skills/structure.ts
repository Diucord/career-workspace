// resume_structure_checker: 프로젝트 항목이 [문제 정의 → 해결 과정 → 성과 및 레슨런] 구조인지 규칙으로 점검한다.
// 내용의 사실 여부는 판단하지 않는다. 비어 있거나 나열식인 칸을 찾아 줄 뿐이다.
import type { Profile, Project } from '../types'

export interface Issue { level: 'warn' | 'info'; msg: string }
export interface ProjectCheck { project: Project; issues: Issue[] }
export interface StructureResult { profile: Issue[]; projects: ProjectCheck[]; warnCount: number }

const TEAM = /(우리|팀이|팀원들과|함께)/
const SELF = /(직접|담당|제가|내가|설계|구현|개발했|작성했)/
const OBSERVED = /(\d|이후|증가|감소|단축|절감|향상|개선|줄었|늘었)/
const LISTING = /^[-•\s]*[^.]{0,28}(진행|구축|개발|제작|분석|설계|모니터링|운영)(\s*및\s*[가-힣 ]{1,12})?\s*$/

export function checkStructure(projects: Project[], profile: Profile): StructureResult {
  const pr: Issue[] = []
  const sentences = profile.summary.split(/[.!?\n]+/).map((s) => s.trim()).filter(Boolean).length
  if (!profile.summary.trim()) pr.push({ level: 'warn', msg: '상단 요약이 비어 있습니다. "나는 어떤 문제를 푸는 사람인지 + 이를 증명하는 경험 2개"를 5~10줄로 쓰세요.' })
  else if (sentences < 3) pr.push({ level: 'info', msg: `상단 요약이 ${sentences}문장입니다. 직무 정체성 → 경험 2개 증명 → 지원 회사에서 낼 임팩트 순으로 5~10줄을 권장합니다.` })
  else if (sentences > 10) pr.push({ level: 'info', msg: `상단 요약이 ${sentences}문장으로 깁니다. 10줄 안쪽으로 줄이세요.` })

  const checks = projects.map((p): ProjectCheck => {
    const i: Issue[] = []
    const lesson = (p as Project & { lesson?: string }).lesson ?? ''
    if (!p.problem.trim()) i.push({ level: 'warn', msg: '문제 정의가 없습니다. 어떤 문제·상황이라 이 일을 했는지 적으세요.' })
    if (!p.solution.trim()) i.push({ level: 'warn', msg: '해결 과정이 없습니다. 어떤 선택지 중 무엇을 왜 골랐는지 적으세요.' })
    if (!p.achievements.trim()) i.push({ level: 'warn', msg: '성과가 없습니다. 효과가 없었다면 그 결과로 어떤 결정을 했는지를 적으세요.' })
    else if (!OBSERVED.test(p.achievements)) i.push({ level: 'warn', msg: '성과에 수치나 관찰된 변화("~ 이후 ~ 증가")가 없습니다.' })
    else if (!/\d/.test(p.achievements)) i.push({ level: 'info', msg: '성과에 숫자가 없습니다. 기준과 기간이 있으면 함께 적으세요.' })
    if (!lesson.trim()) i.push({ level: 'info', msg: '레슨런이 비어 있습니다. 이후 달라진 점이나 배운 점을 한 줄 적으세요.' })
    if (!p.contribution.trim()) i.push({ level: 'warn', msg: '개인 기여 범위가 없습니다. 팀이 한 일과 내가 직접 한 일을 구분하세요.' })
    else if (TEAM.test(p.contribution) && !SELF.test(p.contribution)) i.push({ level: 'warn', msg: '기여 서술이 팀 성과처럼 읽힙니다. 직접 설계·구현한 범위를 주어로 쓰세요.' })
    const lines = [p.summary, p.solution, p.achievements].join('\n').split('\n').map((l) => l.trim()).filter(Boolean)
    const listed = lines.filter((l) => LISTING.test(l))
    if (listed.length) i.push({ level: 'warn', msg: `결과물만 나열한 줄이 있습니다: "${listed[0].slice(0, 30)}". 왜 했고 무엇이 달라졌는지 붙이세요.` })
    if (!p.techStack.length) i.push({ level: 'info', msg: '기술 스택이 비어 있어 공고 일치율 계산에서 제외됩니다.' })
    return { project: p, issues: i }
  })
  const warnCount = pr.filter((x) => x.level === 'warn').length + checks.reduce((n, c) => n + c.issues.filter((x) => x.level === 'warn').length, 0)
  return { profile: pr, projects: checks, warnCount }
}
