// 외부 LLM(ChatGPT·Claude 등)에 붙여 넣는 프롬프트 템플릿. 이 앱이 LLM을 호출하지는 않는다.
import type { Company, Job, Project } from '../types'

export const RESUME_PROMPT = `너는 수백 장의 이력서를 검토해 온 채용 담당자이자 이력서 코치야.
아래 [자료]만 사용해 이력서 1차안을 만들어줘.

[이력서 3원칙]
1. 맨 위 5~10줄 요약: 나는 어떤 문제를 푸는 사람인지, 서로 다른 경험 2개로 그것을 증명, 이 회사에서 낼 수 있는 임팩트.
2. 툴·스킬 나열 대신, 지원 회사가 지금 풀고 싶은 문제와 가장 맞닿은 경험을 위에 둔다.
3. 모든 경험을 [문제 정의 → 해결 과정 → 성과 및 레슨런]으로 쓴다.

[자료]
① 지원 공고
{{JD}}

② 회사 인재상·핵심 가치
{{TALENT}}

③ 내 경험 (경험마다 왜 했나 / 내가 직접 한 일 / 결과 / 배운 점)
{{EXPERIENCES}}

[작업 순서]
1단계. 공고와 인재상에서 '이 회사가 풀고 싶은 문제' 3개와 인재상 키워드 2~3개를 뽑는다.
2단계. 내 경험을 1단계 문제와 맞닿은 정도로 순위를 매기고, 연결되는 문제를 한 줄로 적는다. 관련성이 낮은 경험은 '아래로 내리거나 뺄 후보'로 분류한다.
3단계. 순위가 높은 경험부터 [문제 정의 / 해결 과정 / 성과 및 레슨런]으로 1~2문장씩 다시 쓴다.
4단계. 상단 요약 5~10줄을 쓴다. 인재상 키워드를 자연스럽게 녹인다.

[지킬 것]
- 자료에 없는 숫자, 성과, 인과관계를 만들지 않는다.
- 정보가 비어 있으면 [확인 필요: 필요한 정보]로 표시하고, 1차안은 끝까지 완성한다.
- 팀 성과를 내 개인 성과처럼 쓰지 않는다.
- 효과가 없었던 결과를 성공으로 포장하지 않고, 그 결과로 내린 결정을 쓴다.
- 인과가 불확실하면 '~ 이후 ~% 증가'처럼 관찰된 사실로만 쓴다.
- 공고 문구를 그대로 베끼지 않는다.
- 과장된 표현(시너지, 창출, 체득, 고도화 등), 쉼표 3개 이상 문장, 중간점(·) 나열, 한글 뒤 영어 괄호 병기를 피한다.

[출력 형식]
A. 회사가 풀고 싶은 문제 & 인재상 키워드
B. 경험 우선순위 (연결되는 문제 / 뺄 후보)
C. 이력서 1차안 (상단 요약 → 우선순위 순서대로 경험)
D. 2차안을 위해 내가 답해야 할 질문 (중요한 순서로 최대 5개)`

export const STRATEGY_PROMPT = `너는 채용 담당자이자 커리어 코치야. 아래 [자료]만 근거로 이 회사 지원 전략을 정리해줘.

[자료]
① 지원 공고
{{JD}}

② 회사 인재상·핵심 가치
{{TALENT}}

③ 내 경험
{{EXPERIENCES}}

[요청]
1. 이 회사가 지금 풀고 싶은 문제 3개 (공고 문구 근거 포함)
2. 공고의 필수 요건과 우대 요건을 나눠, 각각 충족 / 부분 충족 / 미충족 / 확인 필요로 판정하고 근거가 되는 내 경험을 연결
3. 강조할 프로젝트 순서, 줄이거나 뺄 정보
4. 면접에서 검증될 가능성이 높은 기술과 예상 꼬리 질문 5개
5. 지원 전에 보완할 점

[지킬 것]
- 자료에 없는 경력·기술·수치를 만들지 않는다. 근거가 없으면 '확인 필요'로 쓴다.
- 합격 확률을 말하지 않는다.`

const val = (s: string | undefined, empty = '(미입력)') => (s && s.trim() ? s.trim() : empty)

export function fillPrompt(tpl: string, o: { job?: Job; company?: Company; projects: Project[]; includePrivate: boolean }) {
  const j = o.job
  const jd = j ? [`기업: ${j.company}`, `공고명: ${j.title}`, `경력: ${val(j.experience)}`, `근무지: ${val(j.location)}`,
    `주요 업무:\n${val(j.duties)}`, `자격 요건:\n${val(j.required)}`, `우대사항:\n${val(j.preferred)}`,
    `기술 스택: ${j.techStack.join(', ') || '(미입력)'}`, `전형·제출 서류: ${val(j.stages)}`].join('\n') : '(공고를 선택하세요)'
  const list = o.projects.filter((p) => o.includePrivate || p.isPublic)
  const exp = list.length ? list.map((p) => {
    const lesson = (p as Project & { lesson?: string }).lesson
    return [`- ${p.name} (${p.start || '?'} ~ ${p.end || '현재'}${p.role ? ', ' + p.role : ''}${p.company ? ', ' + p.company : ''})`,
      `  기술: ${p.techStack.join(', ') || '(미입력)'}`, `  왜 했나: ${val(p.problem)}`,
      `  내가 직접 한 일: ${val(p.contribution || p.solution)}`, `  결과: ${val(p.achievements)}`, `  배운 점: ${val(lesson)}`].join('\n')
  }).join('\n\n') : '(프로젝트를 먼저 입력하세요)'
  return tpl.split('{{JD}}').join(jd).split('{{TALENT}}').join(val(o.company?.talent)).split('{{EXPERIENCES}}').join(exp)
}
