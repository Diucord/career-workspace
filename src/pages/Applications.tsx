import { useState } from 'react'
import { Plus, Trash2, Pencil } from 'lucide-react'
import { PageHeader, Tabs, Card, Badge, Btn, Empty, FormModal, inputCls, today } from '../components/ui'
import { EntityForm, type FieldSpec } from '../components/EntityForm'
import { useCollection } from '../lib/store'
import { STAGES, type Application } from '../lib/types'

const fields: FieldSpec[] = [
  { key: 'company', label: '회사', required: true }, { key: 'title', label: '직무·공고명', required: true },
  { key: 'stage', label: '전형 상태', type: 'select', options: [...STAGES] },
  { key: 'appliedAt', label: '실제 지원일', type: 'date' },
  { key: 'nextDate', label: '다음 전형 일정', type: 'date' }, { key: 'nextNote', label: '다음 전형 내용' },
  { key: 'notes', label: '메모·피드백·결과', type: 'textarea' },
]
const TONE: Record<string, 'gray' | 'blue' | 'green' | 'red' | 'amber'> = { '최종 합격': 'green', '불합격': 'red', '지원 철회': 'gray' }

export default function Applications() {
  const { items, add, update, remove } = useCollection<Application>('applications')
  const [view, setView] = useState<'칸반' | '테이블'>('칸반')
  const [editing, setEditing] = useState<Application | 'new' | null>(null)

  function move(a: Application, stage: string) {
    if (stage === a.stage) return
    // 지원 완료 상태는 사용자 확인 후 확정
    if (stage === '지원 완료' && !confirm('실제로 지원서를 제출했나요? "지원 완료"로 확정합니다.')) return
    const patch: Partial<Application> = { stage, history: [...a.history, { stage, at: today() }] }
    if (stage === '지원 완료' && !a.appliedAt) patch.appliedAt = today()
    update(a.id, patch)
  }

  const Card1 = (a: Application) => (
    <div key={a.id} className="rounded-2xl border border-line bg-white p-4 text-sm">
      <div className="text-xs text-sub">{a.company}</div>
      <div className="font-medium leading-snug">{a.title}</div>
      {a.nextDate && <div className="mt-1 text-xs text-brand">{a.nextDate} {a.nextNote}</div>}
      <div className="mt-2 flex items-center gap-1">
        <select className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2 py-1.5 text-xs" value={a.stage} onChange={(e) => move(a, e.target.value)}>
          {STAGES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="cursor-pointer p-1 text-sub hover:text-ink" aria-label="수정" onClick={() => setEditing(a)}><Pencil size={13} /></button>
        <button className="cursor-pointer p-1 text-sub hover:text-red-600" aria-label="삭제" onClick={() => { if (confirm('지원 건을 삭제할까요?')) remove(a.id) }}><Trash2 size={13} /></button>
      </div>
    </div>
  )

  return (
    <div>
      <PageHeader title="지원 현황" desc="전형 상태를 옮기면 이력이 기록됩니다."
        actions={<Btn kind="primary" onClick={() => setEditing('new')}><Plus size={16} />지원 건 추가</Btn>} />
      <Tabs tabs={['칸반', '테이블'] as const} value={view} onChange={setView} />
      {items.length === 0 ? <Empty>지원 건이 없습니다. 채용 공고에서 "지원 관리"를 누르거나 직접 추가하세요.</Empty>
        : view === '칸반' ? (
          <div className="flex gap-4 overflow-x-auto pb-3">
            {STAGES.map((s) => {
              const col = items.filter((a) => a.stage === s)
              return (
                <div key={s} className="min-h-40 w-64 shrink-0 rounded-2xl bg-bg p-3">
                  <div className="mb-3 flex items-center justify-between px-1 text-sm font-bold">{s}<Badge tone={TONE[s] ?? 'blue'}>{col.length}</Badge></div>
                  <div className="space-y-3">{col.map(Card1)}</div>
                </div>
              )
            })}
          </div>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="border-b border-line text-left text-xs text-sub">
                <tr>{['회사', '직무', '상태', '지원일', '다음 일정', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 font-medium">{a.company}</td><td className="px-4 py-3">{a.title}</td>
                    <td className="px-4 py-3"><select className={inputCls + ' !w-32 !py-1'} value={a.stage} onChange={(e) => move(a, e.target.value)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></td>
                    <td className="px-4 py-3">{a.appliedAt || '-'}</td><td className="px-4 py-3">{a.nextDate ? `${a.nextDate} ${a.nextNote}` : '-'}</td>
                    <td className="px-4 py-3"><Btn onClick={() => setEditing(a)}><Pencil size={14} /></Btn></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
      {editing && (
        <FormModal title={editing === 'new' ? '지원 건 추가' : '지원 건 수정'} onClose={() => setEditing(null)}>
          {(close) => <EntityForm fields={fields} onCancel={close}
            initial={(editing === 'new' ? { jobId: '', company: '', title: '', stage: '지원 검토', appliedAt: '', nextDate: '', nextNote: '', notes: '', history: [{ stage: '지원 검토', at: today() }] } : editing) as unknown as Record<string, unknown>}
            onSubmit={(v) => {
              if (editing === 'new') add(v as unknown as Omit<Application, 'id'>)
              else {
                const patch = v as unknown as Application
                const hist = patch.stage !== editing.stage ? [...editing.history, { stage: patch.stage, at: today() }] : editing.history
                update(editing.id, { ...patch, history: hist })
              }
              setEditing(null)
            }} />}
        </FormModal>
      )}
    </div>
  )
}
