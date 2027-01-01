export type Id = { id: string }

export interface Profile {
  name: string; email: string; phone: string; links: string; summary: string
  totalCareer?: string // 이력서 '총 경력' 표기 (예: 3년 1개월)
}
export interface Employment extends Id {
  company: string; title: string; start: string; end: string; current: boolean; summary: string
  corp?: string; dept?: string; salary?: string; leaveReason?: string; kind?: '경력' | '사외 경력'
}
export interface Project extends Id {
  name: string; company: string; start: string; end: string; role: string
  techStack: string[]; summary: string; contribution: string
  problem: string; solution: string; achievements: string; lesson?: string; evidence: string; isPublic: boolean
  oneDomain?: string; oneWhat?: string; oneResult?: string; oneLine?: string // 프로젝트 한 줄
  subtitle?: string; client?: string; stackDetail?: string; coreSkills?: string; contributions?: string // 경력기술서 양식
  artifacts?: Artifact[]
}
export interface Artifact { id: string; kind: 'file' | 'link'; name: string; url?: string; size?: number; mime?: string }
export interface Education extends Id {
  school: string; major: string; degree: string; start: string; end: string; note?: string
}
export interface Extra extends Id {
  kind: string; title: string; org: string; date: string; description: string
  award?: string; affiliation?: string; host?: string; period?: string
}
export interface Language extends Id {
  lang: string; exam: string; score: string; date: string; expires: string; note?: string
}
export interface Company extends Id {
  name: string; homepage: string; careersUrl: string; industry: string; size: string
  location: string; roles: string; interest: string; priority: string
  talent: string; strategy: string; sourceUrl: string; checkedAt: string; notes: string
}
export interface Job extends Id {
  company: string; title: string; url: string; postedAt: string; deadline: string
  alwaysOpen: boolean; experience: string; location: string; employType: string
  duties: string; required: string; preferred: string; techStack: string[]
  stages: string; saved: boolean; excluded: boolean; checkedAt: string; notes: string
}
export interface Application extends Id {
  jobId: string; company: string; title: string; stage: string
  appliedAt: string; nextDate: string; nextNote: string; notes: string
  history: { stage: string; at: string }[]
}
export interface DocItem extends Id {
  kind: 'resume' | 'career-desc'; title: string; company: string
  status: string; content: string; createdAt: string
}
export interface Resume extends Id {
  title: string; company: string; jobTitle: string; status: '작성 중' | '작성 완료' | '제출 완료'
  summary: string; projectIds: string[]; includeEdu: boolean; includeExtras: boolean
  fontSize: number; updatedAt: string; snapshot: string; detail?: boolean
}
export interface CoverLetter extends Id {
  company: string; question: string; limit: number; answer: string; updatedAt: string
}
export interface InterviewQ extends Id {
  category: string; question: string; answer: string; prepared: boolean; seed: boolean
}
export interface Task extends Id {
  title: string; due: string; done: boolean
}

export const STAGES = [
  '지원 검토', '서류 준비 중', '지원 예정', '지원 완료', '서류 심사', '서류 합격',
  '코딩테스트', '과제 전형', '1차 면접', '2차 면접', '처우 협의', '최종 합격', '불합격', '지원 철회',
] as const
export const APPLIED_STAGES: string[] = STAGES.slice(3) as unknown as string[]

export type JdLevel = '' | '상' | '중' | '하'
export interface JdRow extends Id {
  upper: string; lower: string; req: string; skill: string; evidence: string; level: JdLevel
}
export interface JdAnalysis extends Id {
  jobId: string; rows: JdRow[]; firstLine: string; updatedAt: string
}

export interface Assignment extends Id {
  company: string; title: string; dueAt: string; status: '진행 중' | '제출 완료'; brief: string
  rewrites: { id: string; phrase: string; myQ: string; todo: string }[]
  problem: string; cause: string; solution: string; effect: string; risk: string; why: string
  facts: { id: string; fact: string; interp: string }[]
  checks: Record<string, boolean>
  qa: { id: string; q: string; ack: string; reason: string; alt: string }[]
  ptMinutes: number; notes: string; updatedAt: string
}
