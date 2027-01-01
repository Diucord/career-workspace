// 서류 평가: 경력기술서(프로젝트 상세)를 공고 기준으로 규칙 점검한다. 외부 전송 없음.
// 점수는 "문서가 공고에 맞게 정리됐는지"를 센 모의 값이며 합격 확률이 아니다.
import { checkAiTell } from './aiTell'
import { tokens as rawTokens } from './jdAnalysis'
import type { Project } from '../types'

const GENERIC = new Set(['환경', '시스템', '구축', '설계', '구현', '방식', '서비스', '처리', '제공', '적용', '관리'])
const tokens = (t: string) => rawTokens(t).filter((w) => !GENERIC.has(w))
export const docText = (p: Project) => [p.name, p.subtitle, p.summary, p.contribution, p.coreSkills, p.achievements, p.contributions, p.stackDetail, p.solution, p.problem].filter(Boolean).join('\n')
const lines = (s: string) => s.split(/\n+/).map((l) => l.replace(/^[\s\-•·*▪●○◦ㆍ\d.)]+/, '').trim()).filter((l) => l.length >= 4)

export type FitLevel = '매우 적합' | '적합' | '부분 충족' | '증빙 보완'
export interface FitRow { req: string; level: FitLevel; project: string; words: string[] }

export function fit(projects: Project[], jd: string): FitRow[] {
  const docs = projects.map((p) => ({ p, set: new Set(tokens(docText(p))) }))
  return lines(jd).slice(0, 40).map((req) => {
    const want = [...new Set(tokens(req))]
    if (!want.length) return null
    const best = docs.map(({ p, set }) => ({ p, words: want.filter((w) => set.has(w)) })).sort((a, b) => b.words.length - a.words.length)[0]
    const n = best?.words.length ?? 0, r = n / want.length
    const level: FitLevel = n >= 3 && r >= 0.5 ? '매우 적합' : n >= 2 ? '적합' : n === 1 ? '부분 충족' : '증빙 보완'
    return { req, level, project: n ? best.p.name : '', words: best?.words ?? [] }
  }).filter((x): x is FitRow => !!x)
}

// JD에서 자주 나온 단어가 경력기술서의 몇 번째 큰 항목에서 처음 나오는지
export function order(projects: Project[], jd: string) {
  const freq = new Map<string, number>()
  tokens(jd).forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1))
  const top = [...freq].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 10)
  const groups = projects.flatMap((p) => (p.contributions ?? '').split(/\n(?=[①-⑳]\s)/).map((g) => g.trim()).filter(Boolean).map((g) => ({ p: p.name, title: g.split('\n')[0] ?? '', set: new Set(tokens(g)) })))
  return { groups: groups.map((g) => g.title), rows: top.map(([word, n]) => {
    const i = groups.findIndex((g) => g.set.has(word))
    return { word, n, pos: i < 0 ? 0 : i + 1, total: groups.length, title: i < 0 ? '' : groups[i].title }
  }) }
}

const CLAIMS: [RegExp, string][] = [
  [/단독|전담|혼자|독자적으로/, '범위 단정 표현: 공통 플랫폼·타 담당자 구현과 구분되는지 확인'],
  [/전\s*계층|전체\s*계층|전 과정|전 주기/, '"전 계층·전 과정" 표현: 실제 담당 범위와 일치하는지 확인'],
  [/완벽|100\s*%|전량|모든\s/, '절대적 표현: 표본·기준을 붙이거나 완화'],
  [/LangGraph|LangChain/, '프레임워크 표기: 이 프로젝트에서 실제로 쓴 것인지(다른 프로젝트와 혼용 아닌지) 확인'],
  [/환각|hallucination/i, '환각 수치: 집계 단위·평가 방식(LLM Judge/사람)과 표본을 함께 적었는지 확인'],
  [/캐싱|캐시/, '캐시 적중률: 호출 건수 기준인지 입력 토큰 기준인지 확인'],
]
export interface Flag { project: string; text: string; why: string }
export function flags(projects: Project[]): Flag[] {
  const out: Flag[] = []
  for (const p of projects) {
    const sents = docText(p).split(/\n+|(?<=다\.)\s+/).map((s) => s.trim()).filter(Boolean)
    for (const s of sents) {
      for (const [re, why] of CLAIMS) if (re.test(s)) { out.push({ project: p.name, text: s.length > 90 ? s.slice(0, 90) + '…' : s, why }); break }
      if (/\d+(\.\d+)?\s*%/.test(s) && !/(기준|대비|→|에서|비교|중|대상|표본|n=)/.test(s)) out.push({ project: p.name, text: s.length > 90 ? s.slice(0, 90) + '…' : s, why: '비율 수치에 비교 기준·표본이 없음' })
    }
  }
  return out.slice(0, 40)
}

export function metrics(projects: Project[]) {
  return projects.map((p) => {
    const kr = lines(p.achievements).length
    const chars = docText(p).length
    const nums = (docText(p).match(/\d[\d,.]*\s*(%|배|건|개|명|원|초|ms|시간|MB|GB|곳)/g) ?? []).length
    const tell = checkAiTell([p.achievements, p.contributions, p.summary].filter(Boolean).join('\n')).findings
      .filter((f) => f.rule !== '괄호 영어 병기' && f.rule !== '중간점(·)').length
    return { name: p.name, keyResults: kr, chars, nums, tell, groups: (p.contributions ?? '').split(/\n(?=[①-⑳]\s)/).filter((x) => x.trim()).length }
  })
}

export function scores(projects: Project[], rows: FitRow[], fl: Flag[], m: ReturnType<typeof metrics>) {
  const n = Math.max(1, rows.length)
  const fitPct = rows.length ? rows.reduce((a, r) => a + ({ '매우 적합': 1, 적합: 0.75, '부분 충족': 0.4, '증빙 보완': 0 }[r.level]), 0) / n : 0
  const totalChars = m.reduce((a, x) => a + x.chars, 0)
  const avgKr = m.length ? m.reduce((a, x) => a + x.keyResults, 0) / m.length : 0
  const numDensity = totalChars ? m.reduce((a, x) => a + x.nums, 0) / (totalChars / 1000) : 0
  const tell = m.reduce((a, x) => a + x.tell, 0)
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)))
  const items = [
    { t: '직무 적합성', s: clamp(fitPct * 100), note: rows.length ? `공고 항목 ${rows.length}개 중 "매우 적합·적합" ${rows.filter((r) => r.level === '매우 적합' || r.level === '적합').length}개` : '공고를 입력하세요' },
    { t: '정량 근거 밀도', s: clamp(numDensity * 12), note: `1,000자당 수치 ${numDensity.toFixed(1)}개` },
    { t: 'HR 가독성', s: clamp(100 - Math.max(0, avgKr - 5) * 8 - Math.max(0, totalChars / Math.max(1, projects.length) - 5000) / 120), note: `프로젝트당 핵심 성과 평균 ${avgKr.toFixed(1)}개 · 평균 ${Math.round(totalChars / Math.max(1, projects.length)).toLocaleString()}자` },
    { t: '표현 검증', s: clamp(100 - (fl.length / Math.max(1, projects.length)) * 15), note: `확인이 필요한 표현 ${fl.length}건` },
    { t: '문체 (AI 티)', s: clamp(100 - (tell / Math.max(1, projects.length)) * 10), note: `AI 티 ${tell}건 (프로젝트당 ${(tell / Math.max(1, projects.length)).toFixed(1)}건)` },
  ]
  return { items, total: Math.round(items.reduce((a, x) => a + x.s, 0) / items.length) }
}

export function questions(projects: Project[], jd: string, fl: Flag[]): string[] {
  const q: string[] = []
  const jdSet = new Set(tokens(jd))
  const stack = [...new Set(projects.flatMap((p) => tokens(p.stackDetail ?? '').concat(p.techStack.map((t) => t.toLowerCase()))))].filter((w) => jdSet.has(w)).slice(0, 4)
  stack.forEach((w) => q.push(`공고에서 요구한 "${w}"를 왜 선택했고, 대안과 비교해 무엇이 달랐나요?`))
  for (const p of projects) {
    const m = p.achievements.split(/\n+/).filter((l) => /\d\s*%|\d+\s*배/.test(l)).slice(0, 2)
    m.forEach((l) => q.push(`"${l.replace(/^[\s\-•*]+/, '').replace(/\*\*/g, '').slice(0, 60)}…" 수치는 어떤 기준·표본·방법으로 측정했나요? (${p.name})`))
  }
  if (fl.some((f) => /단정|전 계층/.test(f.why))) q.push('팀이 한 일과 본인이 직접 구현한 범위를 나눠서 설명해 주세요.')
  if (fl.some((f) => /환각/.test(f.why))) q.push('환각 건수는 어떤 단위와 기준으로 집계했고, 평가 결과의 신뢰성은 어떻게 검증했나요?')
  q.push('품질 개선과 다른 지표(속도·비용·스키마 완전성)가 충돌했을 때 어떤 기준으로 판단했나요?')
  return [...new Set(q)].slice(0, 10)
}
