// 클라우드 동기화: localStorage는 그대로 캐시로 두고, 로그인하면 Supabase(kv 테이블)에 같이 저장한다.
import { createClient, type SupabaseClient, type Session } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './cloudConfig'

export const cloudConfigured = !!(SUPABASE_URL && SUPABASE_ANON_KEY)
const sb: SupabaseClient | null = cloudConfigured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null
const DIRTY = 'cw-cloud-dirty' // 아직 올리지 못한 키 목록
const PREFIX = 'cw:'
export const KEYS = [
  'employments', 'projects', 'education', 'extras', 'companies', 'jobs', 'applications',
  'documents', 'coverLetters', 'interviewQs', 'tasks', 'profile', 'selfQA', 'skills', 'resumes', 'ui', 'jdAnalyses', 'dataWorksheet', 'assignments', 'languages',
]

let session: Session | null = null
const subs = new Set<() => void>()
export type CloudState = { status: 'off' | 'signedout' | 'syncing' | 'ok' | 'error'; email?: string; msg?: string; at?: string }
let state: CloudState = { status: cloudConfigured ? 'signedout' : 'off' }
function set(s: Partial<CloudState>) { state = { ...state, ...s }; subs.forEach((f) => f()) }
export const cloudSubscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const cloudState = () => state

const dirty = (): string[] => { try { return JSON.parse(localStorage.getItem(DIRTY) || '[]') } catch { return [] } }
const setDirty = (d: string[]) => localStorage.setItem(DIRTY, JSON.stringify([...new Set(d)]))
const timers = new Map<string, number>()

export function cloudPush(key: string) {
  if (!sb) return
  setDirty([...dirty(), key])
  if (!session) return
  clearTimeout(timers.get(key))
  timers.set(key, window.setTimeout(() => flush(key), 800))
}
async function flush(key: string) {
  if (!sb || !session) return
  const raw = localStorage.getItem(PREFIX + key)
  if (raw == null) return
  const { error } = await sb.from('kv').upsert({ user_id: session.user.id, key, value: JSON.parse(raw), updated_at: new Date().toISOString() })
  if (error) { set({ status: 'error', msg: error.message }); return }
  setDirty(dirty().filter((k) => k !== key)); set({ status: 'ok', msg: undefined, at: new Date().toLocaleTimeString('ko-KR') })
}
export async function pushAll() { for (const k of KEYS) if (localStorage.getItem(PREFIX + k) != null) await flush(k) }

// 원격 → 로컬. 아직 못 올린(dirty) 키는 덮어쓰지 않는다.
export async function pullAll(force = false): Promise<number> {
  if (!sb || !session) return 0
  const { data, error } = await sb.from('kv').select('key,value')
  if (error) { set({ status: 'error', msg: error.message }); return 0 }
  const d = force ? [] : dirty(); let n = 0
  for (const r of data ?? []) {
    if (!KEYS.includes(r.key) || d.includes(r.key)) continue
    const v = JSON.stringify(r.value)
    if (localStorage.getItem(PREFIX + r.key) !== v) { localStorage.setItem(PREFIX + r.key, v); n++ }
  }
  return n
}

async function onSession(s: Session | null, reload: () => void) {
  session = s
  if (!s) { set({ status: 'signedout', email: undefined }); return }
  set({ status: 'syncing', email: s.user.email ?? '' })
  const n = await pullAll()
  for (const k of dirty()) await flush(k)
  set({ status: 'ok', at: new Date().toLocaleTimeString('ko-KR') })
  if (n > 0) reload()
}
export async function initCloud(reload: () => void) {
  if (!sb) return
  const { data } = await sb.auth.getSession()
  await onSession(data.session, reload)
  sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') void onSession(s, reload) })
}
export async function signIn(email: string, password: string) {
  if (!sb) return '클라우드가 설정되지 않았습니다'
  const { error } = await sb.auth.signInWithPassword({ email, password }); return error?.message ?? ''
}
export async function signOut() { await sb?.auth.signOut() }
