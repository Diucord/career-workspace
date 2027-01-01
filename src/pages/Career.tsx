import { Rich } from '../components/Rich'
import { Artifacts } from '../components/Artifacts'
import { ProjectForm } from '../components/ProjectForm'
import { ProjectDetail } from '../components/ResumePaper'
import { useState } from 'react'
import { PageHeader, Tabs, Badge, Card, Btn } from '../components/ui'
import { ProjectPolish } from '../components/ProjectPolish'
import { Wand2 } from 'lucide-react'
import { CollectionManager } from '../components/CollectionManager'
import { EntityForm, type FieldSpec } from '../components/EntityForm'
import { useCollection, useDoc } from '../lib/store'
import { assembleOneLine, checkOneLine } from '../lib/skills/oneLine'
import type { Education, Employment, Extra, Language, Profile, Project } from '../lib/types'

function DetailToggle({ p }: { p: Project }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="mt-3">
      <button className="cursor-pointer text-sm font-semibold text-brand" onClick={() => setOpen((v) => !v)}>{open ? '프로젝트 상세 접기' : '프로젝트 상세 보기 (경력기술서 양식)'}</button>
      {open && <div className="mt-3 text-sm"><ProjectDetail p={p} n={-1} /><p className="-mt-6 text-xs text-sub">바꾸려면 오른쪽 연필(수정)을 누르세요. 칸 이름이 위 표와 같은 순서로 나옵니다.</p></div>}
    </div>
  )
}

const TABS = ['기본정보', '재직', '프로젝트', '학력', '어학', '수상·자격·교육'] as const

const profileFields: FieldSpec[] = [
  { key: 'name', label: '이름' }, { key: 'email', label: '이메일' }, { key: 'phone', label: '연락처' },
  { key: 'links', label: '포트폴리오·링크 (한 줄에 하나)', type: 'textarea', rows: 2, wide: true },
  { key: 'totalCareer', label: '총 경력 (이력서 표기)', placeholder: '예: 3년 1개월 (37개월)' },
  { key: 'summary', label: '한 줄 소개 / 요약', type: 'textarea', rows: 4 },
]
const empFields: FieldSpec[] = [
  { key: 'company', label: '회사', required: true }, { key: 'title', label: '직책·직급' },
  { key: 'start', label: '입사', type: 'month' }, { key: 'end', label: '퇴사', type: 'month' },
  { key: 'current', label: '재직 중', type: 'checkbox' },
  { key: 'corp', label: '법인명 (이력서 표기)', placeholder: '예: ㈜휴트리온' }, { key: 'dept', label: '부서명' },
  { key: 'kind', label: '구분', type: 'select', options: ['경력', '사외 경력'], hint: '학습조교·연구실 등은 "사외 경력"으로 두면 이력서에 따로 표시됩니다.' },
  { key: 'salary', label: '연봉', placeholder: '예: 4,300만 (상여금 포함)' },
  { key: 'summary', label: '주요 업무', type: 'textarea', rows: 12, wide: true,
    hint: '이력서에 그대로 표시됩니다. 줄 머리 기호: "# " 큰 제목, "## " 프로젝트, "### " 소제목, "- " 항목, "  - " 하위 항목. 기호 없는 줄은 일반 문장.' },
  { key: 'leaveReason', label: '퇴사 사유', type: 'textarea', rows: 2, wide: true },
]
const eduFields: FieldSpec[] = [
  { key: 'school', label: '학교', required: true }, { key: 'major', label: '전공' },
  { key: 'degree', label: '학위', type: 'select', options: ['학사', '석사', '박사', '수료', '기타'] },
  { key: 'start', label: '입학', type: 'month' }, { key: 'end', label: '졸업', type: 'month' },
  { key: 'note', label: '메모 (전과·편입 등 배경)', type: 'textarea', rows: 3, hint: '이력서 학력 아래에 함께 표시됩니다.' },
]
const langFields: FieldSpec[] = [
  { key: 'lang', label: '언어', type: 'select', options: ['영어', '일본어', '중국어', '독일어', '프랑스어', '스페인어', '한국어', '기타'] },
  { key: 'exam', label: '시험·증빙', required: true, placeholder: '예: TOEIC, TOEIC Speaking, OPIc, TOEFL, JLPT, HSK' },
  { key: 'score', label: '점수·등급', placeholder: '예: 900 / IH / N2' },
  { key: 'date', label: '취득일', type: 'month' }, { key: 'expires', label: '만료일', type: 'month', hint: '유효기간이 없으면 비워 두세요. 공고 지원 자격 확인에 쓰입니다.' },
  { key: 'note', label: '메모', type: 'textarea', rows: 2 },
]
const extraFields: FieldSpec[] = [
  { key: 'kind', label: '구분', type: 'select', options: ['수상', '자격증', '교육', '연구·논문', '기타'] },
  { key: 'title', label: '제목', required: true }, { key: 'org', label: '기관' },
  { key: 'date', label: '일자', type: 'month' },
  { key: 'award', label: '수상명 (수상일 때)' }, { key: 'affiliation', label: '소속 (수상 당시)' },
  { key: 'host', label: '주최·주관' }, { key: 'period', label: '교육 기간 (교육일 때)', placeholder: '예: 2025.01 - 2025.03' },
  { key: 'description', label: '설명 / 주요 수행 내용', type: 'textarea', rows: 10, wide: true, hint: '줄 머리 기호: "# " 큰 제목, "## " 프로젝트, "### " 소제목, "- " 항목.' },
]

const period = (s: string, e: string, cur?: boolean) => (!s && !e && !cur) ? '기간은 개요 참고' : `${s || '?'} ~ ${cur ? '현재' : e || '?'}`

export default function Career() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('기본정보')
  const { items: emps } = useCollection<Employment>('employments')
  const { items: allProjects } = useCollection<Project>('projects')
  const [polishId, setPolishId] = useState('')
  const polish = allProjects.find((x) => x.id === polishId)

  const projFields: FieldSpec[] = [
    { key: 'name', label: '프로젝트명', required: true, wide: true },
    { key: 'subtitle', label: '부제 (경력기술서 제목 둘째 줄)', wide: true },
    { key: 'company', label: '회사/소속', type: 'select', options: emps.map((e) => e.company) },
    { key: 'client', label: '소속·발주 (표에 그대로 표시)', type: 'textarea', rows: 2, placeholder: '㈜회사명·KT ds\nClient: KT Enterprise' },
    { key: 'role', label: '역할·직책', placeholder: '예: 백엔드 설계·구현 리드' },
    { key: 'start', label: '시작', type: 'month' }, { key: 'end', label: '종료', type: 'month' },
    { key: 'techStack', label: '기술 스택 (칩)', type: 'tags' },
    { key: 'stackDetail', label: '기술 스택 및 환경 (분류별)', type: 'textarea', rows: 4, hint: '한 줄에 "- **분류**: 항목" 형식. 예: - **Backend**: Python, FastAPI' },
    { key: 'summary', label: '프로젝트 개요', type: 'textarea', hint: '문단은 빈 줄로 나눕니다.' },
    { key: 'contribution', label: '담당 범위 (개인 기여 기준)', type: 'textarea' },
    { key: 'coreSkills', label: '핵심 기술 역량', type: 'textarea', rows: 2, hint: '· 로 구분해 한 줄로' },
    { key: 'achievements', label: '핵심 성과 (Key Results)', type: 'textarea', hint: '한 줄에 "- **제목**: 내용"' },
    { key: 'contributions', label: '주요 업무 및 기술적 기여', type: 'textarea', rows: 8, hint: '"① 큰 제목" 줄 아래에 "- **소제목**: 내용", 하위 항목은 두 칸 들여 "  - 내용"' },
    { key: 'problem', label: '기술적 문제', type: 'textarea' },
    { key: 'solution', label: '설계·구현 방향과 의사결정', type: 'textarea' },
    { key: 'lesson', label: '레슨런 (배운 점, 이후 달라진 것)', type: 'textarea', rows: 2 },
    { key: 'evidence', label: '증빙 (링크·산출물)', type: 'textarea', rows: 2 },
    { key: 'oneDomain', label: '① 어떤 회사인가', hint: '하는 일로 적으세요. 예: 소상공인 예약 관리 앱을 만드는 회사', wide: true },
    { key: 'oneWhat', label: '② 무엇을 했나', hint: '만들거나 바꾼 것. 예: 예약 알림을 자동으로 보내는 기능을 만들었다', wide: true },
    { key: 'oneResult', label: '③ 무엇이 달라졌나', hint: '측정한 값만 쓰세요. 예: 노쇼가 줄었다', wide: true },
    { key: 'oneLine', label: '한 줄 요약 (①②③을 합친 최종본)', hint: '위 세 칸을 이어 다듬어 쓰세요. 비워 두면 세 칸을 이어 붙여 보여 줍니다.', type: 'textarea', rows: 2 },
    { key: 'isPublic', label: '공개용 포트폴리오에 포함 가능', type: 'checkbox' },
  ]

  return (
    <div>
      <PageHeader title="커리어 마스터" desc="모든 문서의 원천 데이터입니다. 여기에 입력한 내용만 이력서·경력기술서에 사용됩니다." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === '기본정보' && <ProfileForm />}
      {tab === '재직' && (
        <CollectionManager<Employment> storeKey="employments" label="재직 정보" fields={empFields}
          blank={{ company: '', title: '', start: '', end: '', current: false, summary: '', kind: '경력' }}
          sort={(a, b) => (b.start || '').localeCompare(a.start || '')}
          render={(e) => (<>
            <div className="flex items-center gap-2"><b>{e.corp || e.company}</b>{(e.dept || e.title) && <span className="text-sub">{[e.dept, e.title].filter(Boolean).join(' / ')}</span>}{e.kind === '사외 경력' && <Badge>사외 경력</Badge>}{e.current && <Badge tone="blue">재직 중</Badge>}</div>
            <div className="text-xs text-sub">{period(e.start, e.end, e.current)}</div>
            {e.summary && <div className="mt-3 border-t border-line pt-3 text-sm leading-relaxed"><Rich text={e.summary} /></div>}
          </>)} />
      )}
      {tab === '프로젝트' && (
        <CollectionManager<Project> storeKey="projects" label="프로젝트" fields={projFields}
          blank={{ name: '', company: '', start: '', end: '', role: '', techStack: [], summary: '', contribution: '', problem: '', solution: '', achievements: '', lesson: '', evidence: '', isPublic: true, oneDomain: '', oneWhat: '', oneResult: '', oneLine: '' }}
          sort={(a, b) => (b.start || '').localeCompare(a.start || '')}
          renderForm={(f) => <ProjectForm {...f} companies={emps.map((e) => e.company)} />}
          extraActions={(p) => <Btn onClick={() => setPolishId(p.id)} aria-label="다듬기"><Wand2 size={14} />다듬기</Btn>}
          render={(p) => (<>
            <div className="flex flex-wrap items-center gap-2"><b>{p.name}</b>{!p.isPublic && <Badge tone="amber">비공개</Badge>}</div>
            <div className="text-xs text-sub">{[p.company, p.role, period(p.start, p.end)].filter(Boolean).join(' · ')}</div>
            {(() => {
              const line = p.oneLine?.trim() || (p.oneDomain || p.oneWhat || p.oneResult ? assembleOneLine({ domain: p.oneDomain, what: p.oneWhat, result: p.oneResult }) : '')
              if (!line) return <p className="mt-2 text-xs text-[#98a2b3]">한 줄 요약이 아직 없어요. 수정에서 ①②③ 칸을 채워 보세요.</p>
              const issues = checkOneLine(line, { domain: p.oneDomain })
              return (<div className="mt-3 rounded-xl bg-brand-soft/60 px-4 py-3">
                <div className="text-sm font-semibold text-ink">{line}</div>
                {issues.length === 0 ? <div className="mt-1 text-xs text-emerald-700">한 줄 검사: 걸리는 곳 없음</div>
                  : <ul className="mt-1.5 space-y-0.5 text-xs text-amber-700">{issues.map((i) => <li key={i.message}>· {i.message}</li>)}</ul>}
              </div>)
            })()}
            {p.techStack.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{p.techStack.map((t) => <Badge key={t} tone="blue">{t}</Badge>)}</div>}
            {p.summary && <div className="mt-2 text-sm leading-relaxed text-sub"><Rich text={p.summary} /></div>}
            <DetailToggle p={p} />
            <Artifacts project={p} />
          </>)} />
      )}
      {tab === '학력' && (
        <CollectionManager<Education> storeKey="education" label="학력" fields={eduFields}
          blank={{ school: '', major: '', degree: '', start: '', end: '', note: '' }}
          render={(e) => (<><b>{e.school}</b> <span className="text-sub">{[e.major, e.degree].filter(Boolean).join(' · ')}</span>
            <div className="text-xs text-sub">{period(e.start, e.end)}</div>{e.note && <p className="mt-2 whitespace-pre-wrap text-sm">{e.note}</p>}</>)} />
      )}
      {tab === '어학' && (
        <CollectionManager<Language> storeKey="languages" label="어학" fields={langFields}
          blank={{ lang: '영어', exam: '', score: '', date: '', expires: '', note: '' }}
          sort={(a, b) => (b.date || '').localeCompare(a.date || '')}
          render={(x) => (<><div className="flex items-center gap-2"><Badge>{x.lang}</Badge><b>{x.exam}</b>{x.score && <span className="font-semibold text-brand">{x.score}</span>}</div>
            <div className="text-xs text-sub">{[x.date && `취득 ${x.date}`, x.expires && `만료 ${x.expires}`].filter(Boolean).join(' · ') || '일자 미입력'}</div>
            {x.note && <p className="mt-1 text-sm">{x.note}</p>}</>)} />
      )}
      {tab === '수상·자격·교육' && (
        <CollectionManager<Extra> storeKey="extras" label="항목" fields={extraFields}
          blank={{ kind: '수상', title: '', org: '', date: '', description: '' }}
          sort={(a, b) => (b.date || '').localeCompare(a.date || '')}
          render={(x) => (<><div className="flex items-center gap-2"><Badge>{x.kind}</Badge><b>{x.title}</b></div>
            <div className="text-xs text-sub">{[x.org, x.date].filter(Boolean).join(' · ')}</div>
            {x.description && <p className="mt-1 text-sm">{x.description}</p>}</>)} />
      )}
      {polish && <ProjectPolish key={polish.id} project={polish} onClose={() => setPolishId('')} />}
    </div>
  )
}

function ProfileForm() {
  const [profile, setProfile] = useDoc<Profile>('profile', { name: '', email: '', phone: '', links: '', summary: '' })
  const [saved, setSaved] = useState(false)
  return (
    <Card>
      <EntityForm key={JSON.stringify(profile)} fields={profileFields} initial={profile as unknown as Record<string, unknown>}
        onCancel={() => {}} submitLabel="저장"
        onSubmit={(v) => { setProfile(v as unknown as Profile); setSaved(true); setTimeout(() => setSaved(false), 1500) }} />
      {saved && <p className="mt-2 text-right text-sm text-brand">저장되었습니다.</p>}
      <p className="mt-2 text-xs text-sub">데이터는 이 브라우저에만 저장됩니다. 설정 &gt; 백업으로 내보낼 수 있습니다.</p>
    </Card>
  )
}
