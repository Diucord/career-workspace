import { useState } from 'react'
import { PageHeader, Card, Badge, Btn, Empty, Modal, inputCls, Tabs } from '../components/ui'
import { AiTellReport } from '../components/AiTellReport'
import { useCollection } from '../lib/store'
import type { SkillDef } from '../lib/skills/registry'

const FILTERS = ['전체', '사용 가능', '규칙 기반', 'LLM 필요'] as const
const bump = (v: string) => { const p = v.split('.').map(Number); p[2] = (p[2] || 0) + 1; return p.join('.') }

export default function Skills() {
  const { items, update } = useCollection<SkillDef>('skills')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('전체')
  const [sel, setSel] = useState<SkillDef | null>(null)
  const [sample, setSample] = useState('')

  const list = items.filter((s) => filter === '전체' ? true : filter === '사용 가능' ? s.implemented
    : filter === '규칙 기반' ? s.kind === 'rule' : s.kind === 'llm')
  const cur = sel ? items.find((s) => s.id === sel.id)! : null

  return (
    <div>
      <PageHeader title="스킬 관리" desc="분석·검수 기능을 모듈 단위로 관리합니다. 규칙 기반은 바로 실행되고, LLM 스킬은 API 연동 후 활성화됩니다." />
      <Tabs tabs={FILTERS} value={filter} onChange={setFilter} />
      {list.length === 0 ? <Empty>해당하는 스킬이 없습니다.</Empty> : (
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((s) => (
            <Card key={s.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2"><b>{s.name}</b>
                    <Badge tone={s.kind === 'rule' ? 'green' : 'blue'}>{s.kind === 'rule' ? '규칙 기반' : 'LLM'}</Badge>
                    {!s.implemented && <Badge tone="amber">미구현</Badge>}</div>
                  <div className="mt-0.5 text-xs text-sub">{s.key} · v{s.version}</div>
                  <p className="mt-2 text-sm text-sub">{s.description}</p>
                </div>
                <label className="flex shrink-0 items-center gap-1 text-xs text-sub">
                  <input type="checkbox" checked={s.enabled} disabled={!s.implemented} onChange={(e) => update(s.id, { enabled: e.target.checked })} />활성
                </label>
              </div>
              <div className="mt-3 flex gap-2"><Btn onClick={() => setSel(s)}>{s.implemented ? '테스트 · 설정' : '설정'}</Btn></div>
            </Card>
          ))}
        </div>
      )}
      {cur && (
        <Modal title={cur.name} onClose={() => setSel(null)}>
          <div className="space-y-4">
            <label className="block text-sm"><span className="mb-1 block font-medium text-sub">설명</span>
              <textarea className={inputCls} rows={2} value={cur.description} onChange={(e) => update(cur.id, { description: e.target.value })} /></label>
            {cur.kind === 'llm' && (
              <label className="block text-sm"><span className="mb-1 block font-medium text-sub">프롬프트 (LLM 연동 시 사용)</span>
                <textarea className={inputCls} rows={5} value={cur.prompt} onChange={(e) => update(cur.id, { prompt: e.target.value })} /></label>)}
            <div className="flex items-center gap-2 text-sm text-sub">버전 v{cur.version}
              <Btn onClick={() => update(cur.id, { version: bump(cur.version) })}>패치 버전 올리기</Btn></div>
            {cur.key === 'ai_tell_checker' ? (
              <div>
                <div className="mb-1 text-sm font-medium text-sub">테스트 실행</div>
                <textarea className={inputCls} rows={6} placeholder="검사할 자기소개서·포트폴리오 문장을 붙여 넣으세요" value={sample} onChange={(e) => setSample(e.target.value)} />
                <div className="mt-3"><AiTellReport text={sample} /></div>
              </div>
            ) : !cur.implemented && <p className="rounded-lg bg-bg p-3 text-sm text-sub">아직 실행 코드가 없습니다. LLM 연동(서버 측 키 관리) 이후 구현됩니다.</p>}
          </div>
        </Modal>
      )}
    </div>
  )
}
