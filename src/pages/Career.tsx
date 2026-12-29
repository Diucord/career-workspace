import { useState } from 'react'
import { PageHeader, Tabs, Badge, Card } from '../components/ui'
import { CollectionManager } from '../components/CollectionManager'
import { EntityForm, type FieldSpec } from '../components/EntityForm'
import { useCollection, useDoc } from '../lib/store'
import type { Education, Employment, Extra, Profile, Project } from '../lib/types'

const TABS = ['기본정보', '재직', '프로젝트', '학력', '수상·자격·교육'] as const

const profileFields: FieldSpec[] = [
  { key: 'name', label: '이름' }, { key: 'email', label: '이메일' }, { key: 'phone', label: '연락처' },
  { key: 'links', label: '링크 (GitHub, 블로그 등)', wide: true },
  { key: 'summary', label: '한 줄 소개 / 요약', type: 'textarea', rows: 4 },
]
const empFields: FieldSpec[] = [
  { key: 'company', label: '회사', required: true }, { key: 'title', label: '직책·직급' },
  { key: 'start', label: '입사', type: 'month' }, { key: 'end', label: '퇴사', type: 'month' },
  { key: 'current', label: '재직 중', type: 'checkbox' },
  { key: 'summary', label: '담당 업무 요약', type: 'textarea' },
]
const eduFields: FieldSpec[] = [
  { key: 'school', label: '학교', required: true }, { key: 'major', label: '전공' },
  { key: 'degree', label: '학위', type: 'select', options: ['학사', '석사', '박사', '수료', '기타'] },
  { key: 'start', label: '입학', type: 'month' }, { key: 'end', label: '졸업', type: 'month' },
]
const extraFields: FieldSpec[] = [
  { key: 'kind', label: '구분', type: 'select', options: ['수상', '자격증', '교육', '연구·논문', '기타'] },
  { key: 'title', label: '제목', required: true }, { key: 'org', label: '기관' },
  { key: 'date', label: '일자', type: 'month' }, { key: 'description', label: '설명', type: 'textarea' },
]

const period = (s: string, e: string, cur?: boolean) => `${s || '?'} ~ ${cur ? '현재' : e || '?'}`

export default function Career() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('기본정보')
  const { items: emps } = useCollection<Employment>('employments')

  const projFields: FieldSpec[] = [
    { key: 'name', label: '프로젝트명', required: true, wide: true },
    { key: 'company', label: '회사/소속', type: 'select', options: emps.map((e) => e.company) },
    { key: 'role', label: '역할·직책', placeholder: '예: 백엔드 설계·구현 리드' },
    { key: 'start', label: '시작', type: 'month' }, { key: 'end', label: '종료', type: 'month' },
    { key: 'techStack', label: '기술 스택', type: 'tags' },
    { key: 'summary', label: '프로젝트 개요', type: 'textarea' },
    { key: 'contribution', label: '담당 역할 및 기여 범위 (개인 기여 기준)', type: 'textarea' },
    { key: 'problem', label: '기술적 문제', type: 'textarea' },
    { key: 'solution', label: '설계·구현 방향과 의사결정', type: 'textarea' },
    { key: 'achievements', label: '성과 (측정 기준과 함께)', type: 'textarea' },
    { key: 'lesson', label: '레슨런 (배운 점, 이후 달라진 것)', type: 'textarea', rows: 2 },
    { key: 'evidence', label: '증빙 (링크·산출물)', type: 'textarea', rows: 2 },
    { key: 'isPublic', label: '공개용 포트폴리오에 포함 가능', type: 'checkbox' },
  ]

  return (
    <div>
      <PageHeader title="커리어 마스터" desc="모든 문서의 원천 데이터입니다. 여기에 입력한 내용만 이력서·경력기술서에 사용됩니다." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === '기본정보' && <ProfileForm />}
      {tab === '재직' && (
        <CollectionManager<Employment> storeKey="employments" label="재직 정보" fields={empFields}
          blank={{ company: '', title: '', start: '', end: '', current: false, summary: '' }}
          sort={(a, b) => (b.start || '').localeCompare(a.start || '')}
          render={(e) => (<>
            <div className="flex items-center gap-2"><b>{e.company}</b>{e.title && <span className="text-sub">{e.title}</span>}{e.current && <Badge tone="blue">재직 중</Badge>}</div>
            <div className="text-xs text-sub">{period(e.start, e.end, e.current)}</div>
            {e.summary && <p className="mt-2 whitespace-pre-wrap text-sm">{e.summary}</p>}
          </>)} />
      )}
      {tab === '프로젝트' && (
        <CollectionManager<Project> storeKey="projects" label="프로젝트" fields={projFields}
          blank={{ name: '', company: '', start: '', end: '', role: '', techStack: [], summary: '', contribution: '', problem: '', solution: '', achievements: '', lesson: '', evidence: '', isPublic: true }}
          sort={(a, b) => (b.start || '').localeCompare(a.start || '')}
          render={(p) => (<>
            <div className="flex flex-wrap items-center gap-2"><b>{p.name}</b>{!p.isPublic && <Badge tone="amber">비공개</Badge>}</div>
            <div className="text-xs text-sub">{[p.company, p.role, period(p.start, p.end)].filter(Boolean).join(' · ')}</div>
            {p.techStack.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{p.techStack.map((t) => <Badge key={t} tone="blue">{t}</Badge>)}</div>}
            {p.summary && <p className="mt-2 text-sm text-sub line-clamp-2">{p.summary}</p>}
          </>)} />
      )}
      {tab === '학력' && (
        <CollectionManager<Education> storeKey="education" label="학력" fields={eduFields}
          blank={{ school: '', major: '', degree: '', start: '', end: '' }}
          render={(e) => (<><b>{e.school}</b> <span className="text-sub">{[e.major, e.degree].filter(Boolean).join(' · ')}</span>
            <div className="text-xs text-sub">{period(e.start, e.end)}</div></>)} />
      )}
      {tab === '수상·자격·교육' && (
        <CollectionManager<Extra> storeKey="extras" label="항목" fields={extraFields}
          blank={{ kind: '수상', title: '', org: '', date: '', description: '' }}
          sort={(a, b) => (b.date || '').localeCompare(a.date || '')}
          render={(x) => (<><div className="flex items-center gap-2"><Badge>{x.kind}</Badge><b>{x.title}</b></div>
            <div className="text-xs text-sub">{[x.org, x.date].filter(Boolean).join(' · ')}</div>
            {x.description && <p className="mt-1 text-sm">{x.description}</p>}</>)} />
      )}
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
