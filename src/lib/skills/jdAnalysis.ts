// JD 뜯어 읽기: 반복 단어 집계, 줄 단위 요구사항 추출, 내 경험 후보 찾기 (모두 규칙 기반)
import type { Job, JdRow, Project } from '../types'

const STOP = new Set(['및', '등', '또는', '있는', '있으며', '경험', '이상', '이하', '우대', '업무', '담당', '관련', '통해', '위한', '대한', '가능', '가진', '있습니다', '합니다', '하는', '하여', '에서', '으로', '그리고', '지원', '필수', '자격', '요건', '사항', '능력', '이해', '수행', '개발', '운영', '활용', '기반', '분야', '프로젝트', '회사', '팀과', '함께'])
const PARTICLE = /(으로서|으로|에서|에게|까지|부터|이나|이며|이고|하며|하고|하여|합니다|입니다|을|를|은|는|이|가|의|에|와|과|도|로)$/

export function tokens(text: string): string[] {
  return (text.match(/[A-Za-z][A-Za-z0-9.+#/-]{1,}|[가-힣]{2,}/g) ?? [])
    .map((w) => (/[가-힣]/.test(w) ? w.replace(PARTICLE, '') : w.toLowerCase()))
    .filter((w) => w.length >= 2 && !STOP.has(w))
}

export function jobText(j: Job): string {
  return [j.title, j.duties, j.required, j.preferred, j.techStack.join(' ')].join('\n')
}

// 3번 이상 나온 단어: 팀이 반복해서 말하는 핵심어
export function repeatedWords(j: Job, min = 2): { word: string; n: number }[] {
  const m = new Map<string, number>()
  tokens(jobText(j)).forEach((w) => m.set(w, (m.get(w) ?? 0) + 1))
  return [...m].filter(([, n]) => n >= min).map(([word, n]) => ({ word, n })).sort((a, b) => b.n - a.n || a.word.localeCompare(b.word)).slice(0, 14)
}

const lines = (s: string) => s.split(/\n+/).map((l) => l.replace(/^[\s\-•·*▪●○◦ㆍ\d.)]+/, '').trim()).filter((l) => l.length >= 3)

export function rowsFromJob(j: Job): Omit<JdRow, 'id'>[] {
  const mk = (upper: string, src: string) => lines(src).map((req) => ({ upper, lower: '', req, skill: '', evidence: '', level: '' as const }))
  return [...mk('주요 업무', j.duties), ...mk('자격 요건', j.required), ...mk('우대사항', j.preferred)]
}

// 요구사항 문장과 겹치는 단어가 많은 프로젝트를 후보로 제안. 선택은 사용자가 한다.
export function evidenceCandidates(req: string, projects: Project[]): { p: Project; words: string[] }[] {
  const want = new Set(tokens(req))
  if (!want.size) return []
  return projects.map((p) => {
    const hay = new Set(tokens([p.name, p.summary, p.contribution, p.problem, p.solution, p.achievements, p.oneWhat, p.techStack.join(' ')].filter(Boolean).join(' ')))
    return { p, words: [...want].filter((w) => hay.has(w)) }
  }).filter((x) => x.words.length > 0).sort((a, b) => b.words.length - a.words.length).slice(0, 3)
}

export function firstLineDraft(rows: JdRow[], words: { word: string }[]): string {
  const top = rows.filter((r) => r.level === '상')
  if (top.length === 0) return ''
  const skills = [...new Set(top.map((r) => r.skill.trim()).filter(Boolean))].slice(0, 3)
  const ev = [...new Set(top.map((r) => r.evidence.trim()).filter(Boolean))].slice(0, 2)
  const kw = words.slice(0, 3).map((w) => w.word).join(', ')
  return `${skills.length ? skills.join(', ') + ' 역량을 ' : '[필요 역량]을 '}${ev.length ? ev.join(', ') + '에서 직접 ' : '[내 경험]에서 직접 '}발휘한 사람입니다.${kw ? ` (JD 반복 단어: ${kw})` : ''}`
}
