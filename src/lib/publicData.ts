// 배치(GitHub Actions)가 만든 공개 데이터(public/data/*.json)를 읽는다. 개인 데이터가 아니다.
import { useEffect, useState } from 'react'

export interface PubCompany {
  id: string; name: string; tags: string[]; homepage: string; careersUrl: string; applyUrl: string
  talentUrl: string; watchUrl: string; autoJobs: boolean; note?: string; priority?: number; listed?: string
}
// 관심 순위: 1=KAI(1순위), 2=ADD·방산 공공기관, 3=그 외 방산, 9=기타
export const prio = (c?: { priority?: number }) => c?.priority ?? 9
export const prioMap = (cs?: PubCompany[]) => new Map((cs ?? []).map((c) => [c.id, prio(c)]))

export interface PubTalent { sourceUrl: string; text: string; fetchedAt: string; checkedAt: string }
export interface PubWatch { url: string; checkedAt: string; changedAt: string }
export interface PubJob {
  id: string; companyId: string; company: string; title: string; url: string; location: string; kr: boolean
  postedAt: string; description: string; techStack: string[]; status: 'open' | 'closed'
  firstSeen: string; updatedAt: string; closedAt: string
}
export interface RunInfo {
  at: string; seconds: number; mode: string
  jobs: Record<string, { ok: boolean; count?: number; error?: string }>
  talent: Record<string, { ok: boolean; error?: string }>
  watch: Record<string, { ok: boolean; error?: string }>
  totals: { new: number; changed: number; closed: number; open: number; kr: number }
}
export interface PubReview { title: string; link: string; snippet: string; blog: string; date: string; src: 'naver' | 'kakao' }
export interface PubData {
  reviews: Record<string, { fetchedAt: string; items: PubReview[] }>
  companies: PubCompany[]; talent: Record<string, PubTalent>; watch: Record<string, PubWatch>
  jobs: PubJob[]; batch: { last?: RunInfo; runs: RunInfo[] }
}

let cache: Promise<PubData> | null = null
async function j<T>(name: string, fallback: T): Promise<T> {
  try { const r = await fetch(`./data/${name}.json`, { cache: 'no-cache' }); return r.ok ? await r.json() : fallback } catch { return fallback }
}
export function loadPublicData(): Promise<PubData> {
  cache ??= Promise.all([j('companies', []), j('talent', {}), j('watch', {}), j('jobs', []), j('batch', { runs: [] }), j('reviews', {})])
    .then(([companies, talent, watch, jobs, batch, reviews]) => ({ companies, talent, watch, jobs, batch, reviews }))
  return cache
}
export function usePublicData() {
  const [data, setData] = useState<PubData | null>(null)
  useEffect(() => { loadPublicData().then(setData) }, [])
  return data
}

// 회사명 → 공식 홈페이지 도메인의 파비콘 주소. 도메인만 외부(Google 파비콘 서비스)로 전달되며 개인정보는 보내지 않는다.
const norm = (n: string) => n.replace(/\(.*?\)|주식회사|㈜|\s/g, '').toLowerCase()
export function logoUrl(companies: PubCompany[] | undefined, name: string): string {
  const n = norm(name); if (!n || !companies) return ''
  const c = companies.find((x) => norm(x.name) === n) ?? companies.find((x) => { const m = norm(x.name); return m.length >= 2 && (n.includes(m) || m.includes(n)) })
  if (!c?.homepage) return ''
  try { return `https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(new URL(c.homepage).origin)}&size=128` } catch { return '' }
}

// 직무 분류(제목 기준, 위에서부터 먼저 맞는 것). 수집 데이터에 따로 저장하지 않고 화면에서 계산한다.
export const JOB_CATS = ['AI·ML', '데이터', '백엔드·플랫폼', '프론트엔드', '인프라·클라우드', '보안', '로보틱스·임베디드', '연구', '인재풀·공채', '기타 개발'] as const
export type JobCat = (typeof JOB_CATS)[number]
const CAT_RULES: [JobCat, RegExp][] = [
  ['인재풀·공채', /인재\s*(pool|풀|db)|상시채용|수시채용|공채|경력사원/i],
  ['로보틱스·임베디드', /robot|로봇|embedded|임베디드|firmware|펌웨어|autonom|자율|slam|제어|perception|영상처리/i],
  ['보안', /security|보안|정보보호/i],
  ['AI·ML', /(?<![a-z])(ai|ml|llm|nlp|mlops|llmops)(?![a-z])|machine learning|deep learning|agent|에이전트|머신러닝|딥러닝|인공지능|forward deployed|applied/i],
  ['데이터', /data|데이터|analytics|분석/i],
  ['인프라·클라우드', /devops|sre|infra|인프라|클라우드|cloud|network|네트워크/i],
  ['프론트엔드', /front|프론트|react|웹|\bui\b|ios|android|모바일/i],
  ['백엔드·플랫폼', /backend|back-end|백엔드|서버|platform|플랫폼|\bapi\b|software|소프트웨어|\bsw\b|developer|engineer|개발/i],
  ['연구', /research|연구/i],
]
export const jobCat = (j: { title: string }): JobCat => CAT_RULES.find(([, re]) => re.test(j.title))?.[0] ?? '기타 개발'
