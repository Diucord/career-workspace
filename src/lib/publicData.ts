// 배치(GitHub Actions)가 만든 공개 데이터(public/data/*.json)를 읽는다. 개인 데이터가 아니다.
import { useEffect, useState } from 'react'

export interface PubCompany {
  id: string; name: string; tags: string[]; homepage: string; careersUrl: string; applyUrl: string
  talentUrl: string; watchUrl: string; autoJobs: boolean; note?: string; priority?: number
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
