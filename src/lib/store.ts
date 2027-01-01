// 데이터 계층: 지금은 브라우저 localStorage. Supabase 연결 시 read/write만 교체하면 된다.
import { useCallback, useSyncExternalStore } from 'react'
import { SEED_QUESTIONS } from './seed'
import { SKILL_SEEDS } from './skills/registry'
import { cloudPush } from './cloud'

const PREFIX = 'cw:'
const listeners = new Map<string, Set<() => void>>()
const cache = new Map<string, unknown>()

function load<T>(key: string, fallback: T): T {
  if (!cache.has(key)) {
    const raw = localStorage.getItem(PREFIX + key)
    let v: unknown = fallback
    if (raw != null) {
      try { v = JSON.parse(raw) } catch { v = fallback }
      if (key === 'skills' && Array.isArray(v)) { // 새 스킬·구현 상태를 기존 저장본에 병합 (사용자 수정값은 유지)
        const have = v as { id: string }[]
        const merged = SKILL_SEEDS.map((s) => {
          const old = have.find((x) => x.id === s.key) as Record<string, unknown> | undefined
          const base = { id: s.key, ...s, version: '1.0.0', enabled: s.implemented, prompt: s.prompt ?? '' }
          return old ? { ...base, ...old, prompt: (old.prompt as string) || base.prompt, implemented: s.implemented, kind: s.kind, key: s.key, enabled: s.implemented ? (old.enabled ?? true) : false } : base
        })
        v = merged
      }
    }
    else if (key === 'interviewQs') {
      v = SEED_QUESTIONS.map((q, i) => ({ id: `seed-${i}`, ...q, answer: '', prepared: false, seed: true }))
      localStorage.setItem(PREFIX + key, JSON.stringify(v))
    }
    else if (key === 'skills') {
      v = SKILL_SEEDS.map((s) => ({ id: s.key, ...s, version: '1.0.0', enabled: s.implemented, prompt: s.prompt ?? '' }))
      localStorage.setItem(PREFIX + key, JSON.stringify(v))
    }
    cache.set(key, v)
  }
  return cache.get(key) as T
}
function save(key: string, v: unknown) {
  cache.set(key, v)
  try { localStorage.setItem(PREFIX + key, JSON.stringify(v)) }
  catch { window.alert('브라우저 저장소에 쓰지 못했습니다(시크릿 모드이거나 용량 초과). 설정 > 백업·복원에서 내보내기로 보관하세요.') }
  cloudPush(key)
  listeners.get(key)?.forEach((f) => f())
}
function subscribe(key: string) {
  return (cb: () => void) => {
    if (!listeners.has(key)) listeners.set(key, new Set())
    listeners.get(key)!.add(cb)
    return () => listeners.get(key)!.delete(cb)
  }
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function useCollection<T extends { id: string }>(key: string) {
  const items = useSyncExternalStore(subscribe(key), () => load<T[]>(key, []))
  const add = useCallback((v: Omit<T, 'id'>) => {
    const item = { ...v, id: uid() } as T
    save(key, [...load<T[]>(key, []), item]); return item
  }, [key])
  const update = useCallback((id: string, patch: Partial<T>) =>
    save(key, load<T[]>(key, []).map((x) => (x.id === id ? { ...x, ...patch } : x))), [key])
  const remove = useCallback((id: string) =>
    save(key, load<T[]>(key, []).filter((x) => x.id !== id)), [key])
  return { items, add, update, remove }
}

export function useDoc<T extends object>(key: string, fallback: T) {
  const value = useSyncExternalStore(subscribe(key), () => load<T>(key, fallback))
  const set = useCallback((v: T) => save(key, v), [key])
  return [value, set] as const
}

export const COLLECTION_KEYS = [
  'employments', 'projects', 'education', 'extras', 'companies', 'jobs', 'applications',
  'documents', 'coverLetters', 'interviewQs', 'tasks', 'profile', 'selfQA', 'skills', 'resumes', 'ui', 'jdAnalyses', 'dataWorksheet', 'assignments', 'languages',
]

export function exportAll() {
  const out: Record<string, unknown> = {}
  for (const k of COLLECTION_KEYS) {
    const raw = localStorage.getItem(PREFIX + k)
    if (raw != null) out[k] = JSON.parse(raw)
  }
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data: out }, null, 2)
}
export function importAll(text: string) {
  const parsed = JSON.parse(text)
  if (!parsed?.data || typeof parsed.data !== 'object') throw new Error('형식이 올바르지 않습니다')
  for (const k of COLLECTION_KEYS) {
    if (!(k in parsed.data)) continue
    const inc = parsed.data[k]
    // merge: true 이면 같은 id의 항목에 들어온 칸만 덮어쓰고, 나머지 칸·항목은 그대로 둔다
    if (parsed.merge && Array.isArray(inc)) {
      const cur = load<{ id: string }[]>(k, []).slice()
      for (const it of inc as { id: string }[]) {
        const i = cur.findIndex((x) => x.id === it.id)
        if (i >= 0) cur[i] = { ...cur[i], ...it }; else cur.push(it)
      }
      save(k, cur)
    } else save(k, inc)
  }
}
export function clearAll() {
  for (const k of COLLECTION_KEYS) { localStorage.removeItem(PREFIX + k); cache.delete(k); listeners.get(k)?.forEach((f) => f()) }
}

// 브라우저가 저장소를 임의로 정리하지 않도록 영구 저장 요청
if (typeof navigator !== 'undefined' && navigator.storage?.persist) navigator.storage.persist().catch(() => {})
// 다른 탭에서 바뀐 값 반영
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => {
  if (e.key?.startsWith(PREFIX)) { const k = e.key.slice(PREFIX.length); cache.delete(k); listeners.get(k)?.forEach((f) => f()) }
})
