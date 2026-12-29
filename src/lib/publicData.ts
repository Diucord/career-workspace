// 배치(GitHub Actions)가 만든 공개 데이터(public/data/*.json)를 읽는다. 개인 데이터가 아니다.
import { useEffect, useState } from 'react'

export interface PubCompany {
  id: string; name: string; tags: string[]; homepage: string; careersUrl: string; applyUrl: string
  talentUrl: string; watchUrl: string; autoJobs: boolean; note?: string
}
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
export interface PubData {
  companies: PubCompany[]; talent: Record<string, PubTalent>; watch: Record<string, PubWatch>
  jobs: PubJob[]; batch: { last?: RunInfo; runs: RunInfo[] }
}

let cache: Promise<PubData> | null = null
async function j<T>(name: string, fallback: T): Promise<T> {
  try { const r = await fetch(`./data/${name}.json`, { cache: 'no-cache' }); return r.ok ? await r.json() : fallback } catch { return fallback }
}
export function loadPublicData(): Promise<PubData> {
  cache ??= Promise.all([j('companies', []), j('talent', {}), j('watch', {}), j('jobs', []), j('batch', { runs: [] })])
    .then(([companies, talent, watch, jobs, batch]) => ({ companies, talent, watch, jobs, batch }))
  return cache
}
export function usePublicData() {
  const [data, setData] = useState<PubData | null>(null)
  useEffect(() => { loadPublicData().then(setData) }, [])
  return data
}
