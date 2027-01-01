// 자소서 첫 문장 점검(규칙 기반). 참고: 합격 자소서의 첫 문장 유형 분석(노션 글 '합격 자소서 50개에서 뽑은 첫 문장 템플릿 10개').
// 문장의 사실 여부나 합격 가능성은 판단하지 않는다. 쓰는 방식만 점검한다.
import { tokens } from './jdAnalysis'

export type FsType = '업무 강점' | '나만의 경험' | '산업·기업 시각'
export interface FsTypeDef { key: FsType; core: string; templates: string[]; tip: string }

export const FS_TYPES: FsTypeDef[] = [
  { key: '업무 강점', core: '단순한 장점이 아니라 일할 때 드러나는 장점을 쓴다',
    templates: [
      "저는 [업무 상황]에서 '[스스로에게 던지는 질문]'을 가장 먼저 묻는 사람입니다.",
      '제 강점은 [결과]가 나올 때까지 [행동 1]하고 [행동 2]하는 끈기입니다.',
      '[문제]가 생긴 뒤 수습하기보다, [문제]가 생기지 않는 구조를 만드는 사람입니다.',
      "저를 가장 잘 설명하는 키워드는 '[방식] 중심의 [역량]'입니다.",
    ], tip: '다음 문장에 이 강점을 증명하는 경험이 바로 이어져야 합니다.' },
  { key: '나만의 경험', core: '활동을 나열하지 말고 내가 맡은 일과 결과를 쓴다',
    templates: [
      '[활동]에서 [맡은 역할]을 맡아 [처음 단계]부터 [마지막 단계]까지 직접 진행했습니다.',
      '[활동]에서 [현상]이 [의미]라는 것을 직접 확인했습니다.',
      '[프로젝트]에서 [내가 낸 제안]을 해 [결과]를 만들었습니다.',
    ], tip: '활동 이름 대신 지원 직무의 업무 순서에 맞춰 경험을 다시 쓰세요.' },
  { key: '산업·기업 시각', core: '회사 칭찬이 아니라 산업의 과제와 내 기여를 쓴다',
    templates: [
      '[회사·산업]은 [기존 영역]을 넘어 [새 영역]으로 확장하고 있습니다.',
      '[회사·산업]의 성장은 [요인 1]과 [요인 2]에 달려 있습니다. (뒤의 요인이 내 직무가 하는 일)',
      '[과제]가 떠오른 [산업]에서, [내 역량]으로 [영역]의 [목표]에 기여하고 싶습니다.',
    ], tip: '회사·산업 이야기는 기사, 사업보고서, IR 자료로 최근 1년 안의 내용을 확인하고 쓰세요.' },
]

const ABSTRACT = /성실|꼼꼼|열정|소통|책임감|도전정신|노력|최선|긍정|적극적|배려|협력/
const ACTION = /했|만들|검증|개선|맡아|진행|설계|구현|분석|제안|해결|줄였|높였|늘렸|확인/
const T1 = /강점|저는.{0,30}사람입니다|먼저 (묻|고민)|집요|키워드는|구조를 만드는/
const T2 = /활동(하|에서)|프로젝트에서|직접 (진행|확인|체감)|맡아|제안해|경험(했|을)/
const T3 = /산업|시장|성장은|확장하고|과제가|기여하고 싶|지원(했|하게)|업계/

export function classifyFirst(s: string): FsType | '' {
  const c: [FsType, boolean][] = [['산업·기업 시각', T3.test(s)], ['업무 강점', T1.test(s)], ['나만의 경험', T2.test(s)]]
  return c.find(([, ok]) => ok)?.[0] ?? ''
}

export function splitAnswer(answer: string) {
  let t = answer.trim(); let subtitle = ''
  const m = t.match(/^\[([^\]]{1,40})\]\s*/)
  if (m) { subtitle = m[1]; t = t.slice(m[0].length) }
  const i = t.search(/[.!?。]\s|\n/)
  const first = (i < 0 ? t : t.slice(0, i + 1)).trim()
  const rest = i < 0 ? '' : t.slice(i + 1).trim()
  return { subtitle, first, rest }
}

export interface FsIssue { level: 'warn' | 'info'; msg: string }
export interface FsCheck { label: string; state: 'pass' | 'warn' | 'manual' }
export interface FsResult { subtitle: string; first: string; type: FsType | ''; issues: FsIssue[]; checklist: FsCheck[] }

const norm = (n: string) => n.replace(/\(.*?\)|주식회사|㈜|\s/g, '').toLowerCase()

export function checkFirstSentence(o: { answer: string; question?: string; company?: string; otherCompanies?: string[]; subtitle?: string }): FsResult {
  const sp = splitAnswer(o.answer)
  const subtitle = o.subtitle ?? sp.subtitle
  const first = sp.first
  const issues: FsIssue[] = []
  const type = classifyFirst(first)
  if (!first) return { subtitle, first, type: '', issues, checklist: [] }

  if (!type) issues.push({ level: 'info', msg: '세 유형(업무 강점 / 나만의 경험 / 산업·기업 시각) 중 어디에 가까운지 드러나지 않습니다. 결론부터 쓰는 문장으로 시작해 보세요.' })
  const abstract = first.match(ABSTRACT)
  if (abstract && !ACTION.test(first)) issues.push({ level: 'warn', msg: `"${abstract[0]}" 같은 형용사·추상어만 있고 일할 때의 행동이 없습니다. 어떤 상황에서 무엇을 하는지로 바꾸세요.` })
  else if (abstract) issues.push({ level: 'info', msg: `"${abstract[0]}"는 추상어입니다. 행동이 함께 있어 괜찮지만, 다음 문장에서 사례로 증명하세요.` })
  if (first.length > 120) issues.push({ level: 'info', msg: `첫 문장이 ${first.length}자로 깁니다. 결론 한 문장으로 줄이세요.` })
  if (first.length < 15) issues.push({ level: 'info', msg: '너무 짧아 어떤 사람인지 알기 어렵습니다.' })

  const target = o.company ? norm(o.company) : ''
  const mixed = (o.otherCompanies ?? []).filter((n) => { const m = norm(n); return m.length >= 2 && m !== target && !target.includes(m) && !m.includes(target) && norm(o.answer).includes(m) })
  if (mixed.length) issues.push({ level: 'warn', msg: `지원 회사와 다른 회사 이름(${mixed.slice(0, 3).join(', ')})이 본문에 있습니다. 복사해 붙인 흔적인지 확인하세요.` })
  if (type === '산업·기업 시각' && o.company && !norm(first).includes(target) && !/산업|업계|시장/.test(first)) issues.push({ level: 'info', msg: '회사·산업 이야기로 시작하는데 회사나 산업이 문장에 드러나지 않습니다.' })

  if (subtitle) {
    const a = new Set(tokens(subtitle)), b = new Set(tokens(first))
    const common = [...a].filter((w) => b.has(w)).length
    if (a.size && common / a.size >= 0.6) issues.push({ level: 'warn', msg: '소제목과 첫 문장이 같은 말을 반복합니다. 소제목은 키워드, 첫 문장은 그 키워드를 풀어 쓴 정의로 나누세요.' })
  }
  if (o.question?.trim()) {
    const q = [...new Set(tokens(o.question))].slice(0, 8)
    const body = new Set(tokens(o.answer))
    const hit = q.filter((w) => body.has(w))
    if (q.length && hit.length === 0) issues.push({ level: 'warn', msg: `문항의 핵심 단어(${q.slice(0, 4).join(', ')})가 답변에 한 번도 나오지 않습니다. 묻는 말에 그대로 답하세요.` })
    else if (q.length >= 3 && hit.length / q.length < 0.34) issues.push({ level: 'info', msg: `문항 핵심 단어 중 ${hit.length}/${q.length}개만 답변에 쓰였습니다.` })
  }

  const generic = !/\d|'|"|‘|“/.test(first) && !(o.company && norm(first).includes(target)) && first.length < 60 && !type
  if (generic) issues.push({ level: 'info', msg: '다른 지원자가 그대로 가져가도 말이 되는 문장일 수 있습니다. 내 직무·상황이 드러나는 단어를 넣어 보세요.' })

  const restFirst = splitAnswer(sp.rest).first
  const proves = !!restFirst && (/\d/.test(restFirst) || ACTION.test(restFirst))
  const actionWarn = issues.some((i) => i.level === 'warn' && i.msg.includes('추상어'))
  const checklist: FsCheck[] = [
    { label: '형용사 대신 일할 때의 행동이 들어갔나요?', state: actionWarn ? 'warn' : 'pass' },
    { label: '지원 직무에서 가장 중요한 일과 이어지나요?', state: 'manual' },
    { label: '다른 지원자가 그대로 가져가도 말이 되는 문장은 아닌가요?', state: generic || mixed.length ? 'warn' : 'pass' },
    { label: '바로 다음 문장에 이를 증명하는 경험이 있나요?', state: sp.rest ? (proves ? 'pass' : 'warn') : 'warn' },
    { label: '회사·산업 이야기라면 최근 자료로 사실을 확인했나요?', state: 'manual' },
  ]
  return { subtitle, first, type, issues, checklist }
}

// 자소서 제출 전 확인(전체 답변 대상)
export function answerChecks(answer: string): FsIssue[] {
  const out: FsIssue[] = []
  const abs = (answer.match(new RegExp(ABSTRACT.source, 'g')) ?? [])
  if (abs.length >= 3) out.push({ level: 'warn', msg: `추상어(${[...new Set(abs)].slice(0, 4).join(', ')})가 ${abs.length}번 나옵니다. 사례 없이 이어 쓰면 감점되기 쉽습니다.` })
  if (answer.trim() && !/\d/.test(answer)) out.push({ level: 'info', msg: '근거 경험에 숫자가 없습니다. 상황 → 내가 한 행동 → 결과를 수치로 쓰세요(실제 값만).' })
  return out
}
