// job_parser: 붙여넣은 공고 텍스트에서 필드를 규칙으로 추출한다 (LLM 없음). 추출 못 한 칸은 비워 둔다.
import type { Job } from '../types'

const TECH = ['Python', 'Java', 'Kotlin', 'Go', 'TypeScript', 'JavaScript', 'React', 'Node.js', 'FastAPI', 'Django', 'Flask', 'Spring', 'Spring Boot',
  'PyTorch', 'TensorFlow', 'LangChain', 'LangGraph', 'LlamaIndex', 'RAG', 'LLM', 'vLLM', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Kafka', 'Elasticsearch', 'Neo4j', 'GraphQL', 'Terraform', 'GitHub Actions', 'ROS', 'ROS2', 'C++', 'CUDA', 'Airflow', 'Spark', 'MLflow']

const SECTION: [keyof Job, RegExp][] = [
  ['duties', /(주요\s*업무|담당\s*업무|하는\s*일|Responsibilities)/i],
  ['required', /(자격\s*요건|지원\s*자격|필수\s*요건|Requirements|Qualifications)/i],
  ['preferred', /(우대\s*사항|우대\s*조건|Preferred|Nice to have)/i],
  ['stages', /(전형\s*절차|채용\s*절차|제출\s*서류|합류\s*여정|Process)/i],
]

export function parseJobText(raw: string): Partial<Job> {
  const text = raw.replace(/\r/g, '')
  const lines = text.split('\n').map((l) => l.trim())
  const out: Partial<Job> = {}

  // 섹션 분리: 헤딩 줄 이후부터 다음 헤딩 전까지
  let cur: keyof Job | null = null
  const buf: Partial<Record<keyof Job, string[]>> = {}
  for (const l of lines) {
    const head = l.length < 30 ? SECTION.find(([, re]) => re.test(l)) : undefined
    if (/^(근무\s*지|근무\s*지역|마감|접수|고용\s*형태|경력)\s*[:：]/.test(l)) { cur = null; continue }
    if (!head && l.length < 20 && /(혜택|복지|근무\s*조건|기업\s*정보|회사\s*소개|태그|지원\s*전\s*확인)/.test(l)) { cur = null; continue }
    if (head) { cur = head[0]; buf[cur] = buf[cur] ?? []; continue }
    if (cur && l) buf[cur]!.push(l)
  }
  for (const [k] of SECTION) if (buf[k]?.length) (out as Record<string, unknown>)[k] = buf[k]!.join('\n')

  const first = lines.find((l) => l)
  if (first && first.length < 80) out.title = first

  const lower = text.toLowerCase()
  out.techStack = TECH.filter((t) => new RegExp(`(^|[^a-z0-9])${t.toLowerCase().replace(/[+.]/g, '\\$&')}($|[^a-z0-9+])`).test(lower))

  const exp = text.match(/(\d+)\s*년\s*(이상|이하|~|-)?\s*(\d+\s*년)?/) ; if (exp) out.experience = exp[0].trim()
  if (/상시\s*채용|채용\s*시\s*마감/.test(text)) out.alwaysOpen = true
  const dl = text.match(/(?:마감|접수\s*기간|~)\s*[:：]?\s*(20\d{2})[.\-/년\s]+(\d{1,2})[.\-/월\s]+(\d{1,2})/)
  if (dl) out.deadline = `${dl[1]}-${dl[2].padStart(2, '0')}-${dl[3].padStart(2, '0')}`
  const loc = text.match(/(?:근무\s*지역|근무지)\s*[:：]?\s*([^\n]{2,40})/); if (loc) out.location = loc[1].trim()
  if (/인턴/.test(text)) out.employType = '인턴'; else if (/계약직/.test(text)) out.employType = '계약직'; else if (/정규직/.test(text)) out.employType = '정규직'
  const url = text.match(/https?:\/\/\S+/); if (url) out.url = url[0]
  return out
}
