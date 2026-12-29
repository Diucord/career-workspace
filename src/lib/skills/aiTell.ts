// ai_tell_checker: 자기소개서·포트폴리오의 "AI 티" 표현을 규칙 기반으로 검수한다. LLM 호출 없음.
// 기준: 아래 6가지 패턴 + 문장 길이 균일성. 점수·판정이 아니라 "고칠 후보"를 알려주는 도구다.
export type Severity = 'high' | 'mid' | 'info'
export interface Finding {
  rule: string; severity: Severity; start: number; end: number; text: string; message: string; suggestion?: string
}
export interface AiTellResult {
  findings: Finding[]
  stats: { chars: number; sentences: number; avgLen: number; minLen: number; maxLen: number; commas: number; hasNumbers: boolean }
  notes: string[]
}

const GRAND: [RegExp, string][] = [
  [/시너지/g, '구체적으로 누가 무엇을 보완했는지 적으세요'],
  [/가치\s*창출|창출했|창출하/g, '"만들었습니다/늘렸습니다" 등 실제 행동·결과로 바꾸세요'],
  [/혁신(적)?/g, '무엇이 어떻게 달라졌는지 적으세요'],
  [/역량\s*강화/g, '"배웠습니다/익혔습니다"로 충분합니다'],
  [/체득/g, '"배웠습니다/알게 됐습니다"'],
  [/고도화/g, '실제로 한 변경 내용(예: 캐시 추가, 쿼리 개선)을 적으세요'],
  [/도출(했|하)/g, '"찾았습니다/정했습니다"'],
  [/제고/g, '"높였습니다"'],
  [/극대화/g, '얼마나 달라졌는지 수치나 상황으로'],
]
const VAGUE: [RegExp, string][] = [
  [/성공적으로/g, '무엇이 성공이었는지(수치·결과) 적으세요'],
  [/좋은\s*평가를\s*받/g, '누가 어떤 평가를 했는지 적으세요'],
  [/구조적으로/g, '어떤 구조인지 한 줄로 풀어 쓰세요'],
  [/효과적으로|효율적으로/g, '비교 기준(전/후)을 적으세요'],
  [/다양한\s*(경험|역량|방법)/g, '다양한 것 중 실제 하나를 적으세요'],
  [/적극적으로/g, '구체적으로 한 행동을 적으세요'],
]

export function checkAiTell(text: string): AiTellResult {
  const findings: Finding[] = []
  const push = (f: Finding) => findings.push(f)

  // 1. 과하게 거창한 단어
  for (const [re, tip] of GRAND) for (const m of text.matchAll(re))
    push({ rule: '거창한 단어', severity: 'high', start: m.index!, end: m.index! + m[0].length, text: m[0], message: '경험보다 앞서 보이는 표현입니다.', suggestion: tip })
  for (const m of text.matchAll(/[^.\n]*을\s*통해[^.\n]*(창출|달성|구축|확보)[^.\n]*/g))
    push({ rule: '거창한 단어', severity: 'mid', start: m.index!, end: m.index! + m[0].length, text: m[0].trim(), message: '"~을 통해 ~를 창출/달성" 구조는 AI 글에서 매우 흔합니다.', suggestion: '실제로 한 행동을 주어로 짧게 쓰세요' })

  // 4. 구체적이지 않은 표현
  for (const [re, tip] of VAGUE) for (const m of text.matchAll(re))
    push({ rule: '모호한 표현', severity: 'mid', start: m.index!, end: m.index! + m[0].length, text: m[0], message: '어떤 상황인지 떠오르지 않는 표현입니다.', suggestion: tip })

  // 문장 분리
  const sentences: { s: string; start: number }[] = []
  const re = /[^.!?\n]+[.!?]?/g
  for (const m of text.matchAll(re)) if (m[0].trim().length > 1) sentences.push({ s: m[0], start: m.index! })
  const lens = sentences.map((x) => x.s.trim().length)
  const avg = lens.length ? lens.reduce((a, b) => a + b, 0) / lens.length : 0
  const notes: string[] = []

  // 3. 쉼표 남발
  let commas = 0
  for (const { s, start } of sentences) {
    const c = (s.match(/,/g) ?? []).length; commas += c
    if (c >= 3) push({ rule: '쉼표 남발', severity: 'high', start, end: start + s.length, text: s.trim(), message: `한 문장에 쉼표 ${c}개. 여러 행동을 한 문장에 압축했습니다.`, suggestion: '행동마다 문장을 끊으세요' })
    else if (c === 2 && s.length > 60) push({ rule: '쉼표 남발', severity: 'mid', start, end: start + s.length, text: s.trim(), message: '길고 쉼표가 2개입니다.', suggestion: '두 문장으로 나눠보세요' })
  }

  // 2. 문장 길이 균일성
  if (lens.length >= 4) {
    const sd = Math.sqrt(lens.reduce((a, l) => a + (l - avg) ** 2, 0) / lens.length)
    if (sd / avg < 0.3) notes.push(`문장 길이가 거의 같습니다 (평균 ${Math.round(avg)}자, 편차 ${Math.round(sd)}). 짧은 문장을 2~3개 섞어보세요.`)
    if (avg > 70 && Math.min(...lens) > 35) notes.push('긴 문장만 이어집니다. 일부러 짧게 끊을 문장을 정하세요.')
  }

  // 5. 중간점
  for (const m of text.matchAll(/(?<![0-9])\s*·\s*(?![0-9])/g))
    push({ rule: '중간점(·)', severity: 'mid', start: m.index!, end: m.index! + m[0].length, text: m[0].trim(), message: '항목 나열용 중간점은 인위적으로 보입니다.', suggestion: '쉼표, "~부터 ~까지", 슬래시(/)' })

  // 6. 괄호 영어 병기
  for (const m of text.matchAll(/[가-힣]+\s*\(\s*[A-Za-z][A-Za-z0-9\s\-/]*\)/g)) {
    const inner = m[0].match(/\(\s*([^)]*)\)/)![1].trim()
    const acronym = /^[A-Z0-9]{2,8}$/.test(inner)
    push({ rule: '괄호 영어 병기', severity: acronym ? 'info' : 'mid', start: m.index!, end: m.index! + m[0].length, text: m[0], message: acronym ? '기술 약어 병기는 개발 문서에서 허용되는 경우가 많습니다. 첫 등장 한 번만 쓰세요.' : '한글 뒤 영어 괄호 병기는 AI 글의 전형입니다.', suggestion: acronym ? undefined : '한글만, 또는 영어만 쓰세요' })
  }

  // 구체성: 숫자/상황 부재
  const hasNumbers = /\d/.test(text)
  if (sentences.length >= 3 && !hasNumbers) notes.push('숫자가 하나도 없습니다. 인원, 기간, 건수 중 하나를 넣으면 구체적으로 보입니다.')

  // 매끈함 안내
  if (text.trim().length > 0 && findings.length === 0 && notes.length === 0)
    notes.push('규칙에 걸린 표현이 없습니다. 그래도 너무 매끈하면, 본인 말투로 쓴 문장 몇 개는 그대로 남겨두세요.')

  findings.sort((a, b) => a.start - b.start)
  return { findings, notes, stats: { chars: text.length, sentences: sentences.length, avgLen: Math.round(avg), minLen: lens.length ? Math.min(...lens) : 0, maxLen: lens.length ? Math.max(...lens) : 0, commas, hasNumbers } }
}
