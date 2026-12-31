// 내 API 키를 이 브라우저(localStorage)에만 저장하고, 브라우저가 Anthropic API를 직접 호출한다.
// 키는 백업(exportAll)·GitHub·배포 파일에 포함되지 않는다(cw: 접두어를 쓰지 않는 별도 키).
const KEY = 'cw-llm-key', MODEL = 'cw-llm-model'
export const DEFAULT_MODEL = 'claude-sonnet-5-5'
export const getKey = () => localStorage.getItem(KEY) ?? ''
export const setKey = (v: string) => (v ? localStorage.setItem(KEY, v.trim()) : localStorage.removeItem(KEY))
export const getModel = () => localStorage.getItem(MODEL) || DEFAULT_MODEL
export const setModel = (v: string) => (v.trim() ? localStorage.setItem(MODEL, v.trim()) : localStorage.removeItem(MODEL))

export async function askLLM(prompt: string): Promise<string> {
  const key = getKey()
  if (!key) throw new Error('API 키가 없습니다. 환경 설정에서 입력하세요.')
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify({ model: getModel(), max_tokens: 3000, messages: [{ role: 'user', content: prompt }] }),
  })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(d?.error?.message ?? `요청 실패 (${r.status})`)
  return (d.content ?? []).filter((b: { type: string }) => b.type === 'text').map((b: { text: string }) => b.text).join('\n')
}
