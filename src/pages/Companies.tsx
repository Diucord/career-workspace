import { PageHeader, Badge } from '../components/ui'
import { CollectionManager } from '../components/CollectionManager'
import type { FieldSpec } from '../components/EntityForm'
import type { Company } from '../lib/types'

const fields: FieldSpec[] = [
  { key: 'name', label: '기업명', required: true },
  { key: 'industry', label: '산업·분류' },
  { key: 'homepage', label: '공식 홈페이지', type: 'url' },
  { key: 'careersUrl', label: '채용 홈페이지', type: 'url' },
  { key: 'size', label: '기업 규모', type: 'select', options: ['스타트업', '중견', '대기업', '공공·연구기관', '외국계'] },
  { key: 'location', label: '근무 지역' },
  { key: 'roles', label: '관심 직무' },
  { key: 'interest', label: '관심도', type: 'select', options: ['높음', '보통', '낮음'] },
  { key: 'priority', label: '지원 우선순위', type: 'select', options: ['1순위', '2순위', '3순위'] },
  { key: 'talent', label: '공식 인재상·핵심 가치', type: 'textarea' },
  { key: 'strategy', label: '지원 전략 (강조할 경력, 보완점)', type: 'textarea' },
  { key: 'sourceUrl', label: '정보 출처 URL', type: 'url' },
  { key: 'checkedAt', label: '정보 확인일', type: 'date' },
  { key: 'notes', label: '메모', type: 'textarea' },
]

export default function Companies() {
  return (
    <div>
      <PageHeader title="회사 마스터" desc="지원 대상 기업의 기본 정보와 분석을 직접 기록합니다. 출처와 확인일을 함께 남기세요." />
      <CollectionManager<Company> storeKey="companies" label="기업" fields={fields}
        blank={{ name: '', homepage: '', careersUrl: '', industry: '', size: '', location: '', roles: '', interest: '', priority: '', talent: '', strategy: '', sourceUrl: '', checkedAt: '', notes: '' }}
        sort={(a, b) => (a.priority || '9').localeCompare(b.priority || '9') || a.name.localeCompare(b.name)}
        render={(c) => (<>
          <div className="flex flex-wrap items-center gap-2"><b>{c.name}</b>
            {c.priority && <Badge tone="blue">{c.priority}</Badge>}{c.interest && <Badge>관심 {c.interest}</Badge>}</div>
          <div className="text-xs text-sub">{[c.industry, c.size, c.location].filter(Boolean).join(' · ')}</div>
          <div className="mt-1 flex gap-3 text-xs">
            {c.homepage && <a className="text-brand" href={c.homepage} target="_blank" rel="noreferrer">홈페이지</a>}
            {c.careersUrl && <a className="text-brand" href={c.careersUrl} target="_blank" rel="noreferrer">채용 페이지</a>}
            {c.sourceUrl && <span className="text-sub">출처 확인 {c.checkedAt || '날짜 미기재'}</span>}
          </div>
          {c.talent && <p className="mt-2 whitespace-pre-wrap text-sm text-sub line-clamp-3">{c.talent}</p>}
        </>)} />
    </div>
  )
}
