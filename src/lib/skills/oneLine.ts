// 프로젝트 한 줄 검사: "[어떤 일을 하는 회사]에서 [어떤 프로젝트]를 해서 [무엇이 좋아졌는지]"
// 규칙 기반이다. 내용의 사실 여부는 판단하지 못하고, 쓰는 방식만 점검한다.

export interface OneLineParts { domain?: string; what?: string; result?: string }
export interface OneLineIssue { level: 'warn' | 'info'; message: string }

// 초등학교 1학년 테스트: 업계 용어 → 풀어 쓰는 방향
export const JARGON: { term: RegExp; label: string; fix: string }[] = [
  { term: /B2B\s*SaaS/i, label: 'B2B SaaS', fix: '회사들이 돈을 내고 쓰는 프로그램' },
  { term: /고도화|리뉴얼/, label: '고도화·리뉴얼', fix: '무엇을 어떻게 바꿨는지' },
  { term: /온보딩/, label: '온보딩', fix: '처음 쓰는 사람이 쓰기 시작하도록 돕는 과정' },
  { term: /리텐션/, label: '리텐션', fix: '다시 찾아와 계속 쓰는 비율' },
  { term: /PG\s*연동|PG사/i, label: 'PG 연동', fix: '카드·계좌 결제가 되도록 결제 회사와 연결' },
  { term: /\bMVP\b|\bPoC\b|\bKPI\b|\bOKR\b/i, label: '약어(MVP·PoC·KPI)', fix: '풀어서 한 문장으로' },
]
const EMPTY_PHRASES: [RegExp, string][] = [
  [/성공적으로\s*(완료|수행|마무리)/, '"성공적으로 완료"는 무엇이 좋아졌는지 알려 주지 않습니다. 결과를 숫자나 변화로 쓰세요.'],
  [/기여(했|함|하였)/, '"기여함"은 내가 한 일이 보이지 않습니다. 내가 한 일을 동사로 쓰세요.'],
  [/시너지|체득|창출/, '추상적인 표현입니다. 구체적인 변화로 바꾸세요.'],
]

export function assembleOneLine(p: OneLineParts): string {
  const d = (p.domain ?? '').trim(), w = (p.what ?? '').trim(), r = (p.result ?? '').trim()
  if (!d && !w && !r) return ''
  return `${d || '[무슨 일을 하는 회사]'}에서 ${w || '[어떤 프로젝트]'}를 해서 ${r || '[무엇이 좋아졌는지]'}`
}

export function checkOneLine(text: string, parts: OneLineParts = {}): OneLineIssue[] {
  const t = text.trim(); const out: OneLineIssue[] = []
  if (!t) return out
  const hit = JARGON.filter((j) => j.term.test(t))
  hit.forEach((j) => out.push({ level: 'warn', message: `"${j.label}"는 초등학교 1학년이 못 알아듣습니다. → ${j.fix}` }))
  EMPTY_PHRASES.forEach(([re, m]) => { if (re.test(t)) out.push({ level: 'warn', message: m }) })
  if (/\b[A-Z][A-Za-z0-9]*[-_ ]?(프로젝트|project)\b|프로젝트\s*[A-Z][A-Za-z0-9-]+|["“'][^"”']{2,12}["”']\s*프로젝트/i.test(t) && !/^\s*$/.test(t))
    out.push({ level: 'info', message: '사내 프로젝트명·코드명으로 보이는 표현이 있습니다. 외부 사람은 모르는 이름이면 무엇을 하는 프로젝트인지로 바꾸세요.' })
  if (!/\d/.test(t) && !/(줄|늘|높|낮|빨라|단축|감소|증가|개선|절감|해결|없어|없앴|줄였|늘렸)/.test(t))
    out.push({ level: 'warn', message: '무엇이 좋아졌는지(성과)가 보이지 않습니다. 전후 변화나 숫자를 넣으세요. 숫자는 실제 값만 쓰세요.' })
  if (!/에서/.test(t)) out.push({ level: 'info', message: '"[어떤 일을 하는 회사]에서"로 시작해 도메인을 먼저 알려 주세요. 회사 이름만 쓰면 읽는 사람이 무슨 회사인지 모릅니다.' })
  if (t.length > 110) out.push({ level: 'info', message: `한 줄이 ${t.length}자입니다. 두 줄 안에 읽히도록 줄이세요.` })
  if ((parts.domain ?? '') && (parts.domain ?? '').length < 6) out.push({ level: 'info', message: '도메인 칸이 너무 짧습니다. 회사 이름이 아니라 "무슨 일을 하는 회사인지"를 쓰세요.' })
  return out
}
