import { useState, type ReactNode } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Btn, Card, Empty, Modal } from './ui'
import { EntityForm, type FieldSpec } from './EntityForm'
import { useCollection } from '../lib/store'

type Rec = { id: string }

// 입력 폼 + 목록(수정/삭제)을 가진 범용 컬렉션 관리 UI
export function CollectionManager<T extends Rec>({ storeKey, label, fields, blank, render, sort, emptyText, extraActions, renderForm }: {
  storeKey: string; label: string; fields: FieldSpec[]; blank: Omit<T, 'id'>
  render: (item: T) => ReactNode; sort?: (a: T, b: T) => number; emptyText?: string
  extraActions?: (item: T) => ReactNode
  renderForm?: (p: { initial: Record<string, unknown>; onSubmit: (v: Record<string, unknown>) => void; onCancel: () => void }) => ReactNode
}) {
  const { items, add, update, remove } = useCollection<T>(storeKey)
  const [editing, setEditing] = useState<T | 'new' | null>(null)
  const list = sort ? [...items].sort(sort) : items

  return (
    <div>
      <div className="mb-5 flex justify-end">
        <Btn kind="primary" onClick={() => setEditing('new')}><Plus size={16} />{label} 추가</Btn>
      </div>
      {list.length === 0 ? <Empty>{emptyText ?? `등록된 ${label}이(가) 없습니다. 위 버튼으로 직접 입력하세요.`}</Empty> : (
        <div className="space-y-4">
          {list.map((it) => (
            <Card key={it.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">{render(it)}</div>
                <div className="flex shrink-0 gap-1">
                  {extraActions?.(it)}
                  <Btn onClick={() => setEditing(it)} aria-label="수정"><Pencil size={14} /></Btn>
                  <Btn kind="danger" aria-label="삭제" onClick={() => { if (confirm('삭제할까요?')) remove(it.id) }}><Trash2 size={14} /></Btn>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && (
        <Modal wide={!!renderForm} title={`${label} ${editing === 'new' ? '추가' : '수정'}`} onClose={() => setEditing(null)}>
          {(() => {
            const initial = (editing === 'new' ? blank : editing) as Record<string, unknown>
            const onSubmit = (v: Record<string, unknown>) => {
              if (editing === 'new') add(v as Omit<T, 'id'>)
              else update(editing.id, v as Partial<T>)
              setEditing(null)
            }
            return renderForm ? renderForm({ initial, onSubmit, onCancel: () => setEditing(null) })
              : <EntityForm fields={fields} initial={initial} onCancel={() => setEditing(null)} onSubmit={onSubmit} />
          })()}
        </Modal>
      )}
    </div>
  )
}
