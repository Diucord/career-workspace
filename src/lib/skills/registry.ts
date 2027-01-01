import { RESUME_PROMPT, STRATEGY_PROMPT, REVIEW_PROMPT } from './prompts'
export interface SkillDef {
  id: string; key: string; name: string; description: string
  kind: 'rule' | 'llm'; implemented: boolean; version: string; enabled: boolean; prompt: string
}
type Seed = Omit<SkillDef, 'id' | 'version' | 'enabled' | 'prompt'> & { prompt?: string }
const s = (key: string, name: string, description: string, kind: 'rule' | 'llm', implemented = false, prompt = ''): Seed =>
  ({ key, name, description, kind, implemented, prompt })

export const SKILL_SEEDS: Seed[] = [
  s('ai_tell_checker', 'AI 티 검수', '자기소개서·포트폴리오의 AI 티 나는 표현 6종과 문장 길이 균일성을 규칙으로 검사한다.', 'rule', true),
  s('company_research', '기업 분석', '공식 자료 기반 기업 분석', 'llm'),
  s('job_collector', '채용 공고 수집', '허용된 경로에서 공고 수집 (배치)', 'rule'),
  s('job_parser', '채용 공고 정규화', '붙여넣은 공고 텍스트에서 업무·자격·우대·기술 스택·마감일을 규칙으로 추출 (채용 공고 > 공고 붙여넣기)', 'rule', true),
  s('job_matcher', '직무 매칭', '커리어 마스터와 공고 비교', 'llm'),
  s('job_recommender', '맞춤 공고 추천', '매칭 결과 기반 추천', 'rule'),
  s('company_strategy', '기업별 지원 전략', '인재상·공고와 경력 연결. 외부 AI용 프롬프트 템플릿 제공', 'llm', false, STRATEGY_PROMPT),
  s('career_extractor', '경력 데이터 추출', '기존 이력서·경력기술서에서 구조화 추출', 'llm'),
  s('career_validator', '마스터 데이터 검증', '입력 데이터 충돌·누락 검사', 'rule'),
  s('resume_generator', '이력서 생성', '규칙 기반 구성은 이력서 메뉴에서 동작. 아래 프롬프트는 공고·인재상·내 경험을 채워 외부 AI에 붙여 넣는 템플릿', 'rule', false, RESUME_PROMPT),
  s('resume_structure_checker', '이력서 구조 검수', '프로젝트가 [문제 정의 → 해결 과정 → 성과·레슨런] 구조인지, 기여 범위와 성과 근거가 있는지 규칙으로 점검', 'rule', true),
  s('career_description_generator', '경력기술서 생성', '현재는 규칙 기반 구성(경력기술서 메뉴)', 'rule'),
  s('portfolio_generator', '포트폴리오 구성', '슬라이드 구성', 'llm'),
  s('cover_letter_generator', '자기소개서 생성', '문항별 답변 생성·첨삭', 'llm'),
  s('interviewer_review', '면접관 이력서 검토', '지원 회사 면접관이 되어 이력서를 읽고 300자 의견(좋은 점·아쉬운 점·고치는 법)을 쓰게 하는 프롬프트. 공고·인재상·내 경험을 채워 외부 AI에 붙여 넣는 템플릿', 'llm', false, REVIEW_PROMPT),
  s('one_line_checker', '프로젝트 한 줄 검사', '[어떤 일을 하는 회사]에서 [어떤 프로젝트]를 해서 [무엇이 좋아졌는지] 형태인지, 어려운 용어·빈 표현·성과 누락이 없는지 규칙으로 점검 (커리어 마스터 > 프로젝트)', 'rule', true),
  s('first_sentence_checker', '자소서 첫 문장 점검', '첫 문장의 유형(업무 강점·나만의 경험·산업·기업 시각), 추상어, 소제목 중복, 문항 키워드 누락, 다른 회사 이름 혼입을 규칙으로 점검하고 템플릿 10개를 제공 (자기소개서 > 첫 문장 점검)', 'rule', true),
  s('assignment_coach', '과제전형·PT 준비', '안내문 해석, 문제→원인→해결→기대효과→리스크 구조, 관찰 사실/해석 구분, 제출 체크리스트, 꼬리질문 10개(인정→이유→대안) 준비를 관리 (준비 > 과제·PT 준비)', 'rule', true),
  s('hr_reviewer', '채용담당자 관점 평가', '모의 서류 평가', 'llm'),
  s('engineering_reviewer', '현업 개발팀 관점 평가', '모의 서류 평가', 'llm'),
  s('technical_reviewer', '기술 면접관 관점 평가', '모의 서류 평가', 'llm'),
  s('natural_style_editor', 'AI 문체 개선', 'ai_tell_checker 결과를 바탕으로 문장을 자연스럽게 수정', 'llm'),
  s('length_optimizer', '글자 수 최적화', '분량 축소·확장', 'llm'),
  s('fact_checker', '사실·수치 검증', '원문에 없는 경력·수치 탐지', 'llm'),
  s('security_checker', '개인정보·내부 정보 검사', '노출 위험 표현 검사', 'rule'),
  s('interview_generator', '예상 면접 질문 생성', '프로젝트별 예상 질문', 'llm'),
]
