import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader, Tabs, Card, Badge, Btn, Empty, inputCls, searchCls } from '../components/ui'
import { SectionTitle } from '../components/SectionTitle'
import { useCollection, useDoc } from '../lib/store'
import { CATEGORIES, SELF_QA } from '../lib/seed'
import type { InterviewQ } from '../lib/types'

export default function Interview() {
  const { items, add, update, remove } = useCollection<InterviewQ>('interviewQs')
  const [qa, setQa] = useDoc<Record<string, string>>('selfQA', {})
  const [cat, setCat] = useState<string>('전체')
  const [text, setText] = useState('')
  const [newQ, setNewQ] = useState({ category: '프로젝트 검증', question: '' })
  const [open, setOpen] = useState<string | null>(null)

  const list = useMemo(() => items.filter((q) => (cat === '전체' || q.category === cat) && (!text || q.question.toLowerCase().includes(text.toLowerCase()))), [items, cat, text])
  const done = items.filter((q) => q.prepared).length

  return (
    <div>
      <PageHeader title="면접 준비" desc={`질문 ${items.length}개 중 ${done}개 준비 완료. 답변은 실제 경험과 일치해야 합니다.`} />
      <SectionTitle desc="면접 전에 반드시 소리 내어 답할 수 있어야 하는 핵심 질문입니다.">자문자답 5문항</SectionTitle>
      <div className="mb-12 space-y-4">
        {SELF_QA.map((s, i) => (
          <Card key={s.q}>
            <div className="text-[15px] font-bold">Q{i + 1}. {s.q}</div>
            <div className="mb-3 mt-1 text-sm text-sub">{s.hint}</div>
            <textarea className={inputCls} rows={4} placeholder="내 답변" value={qa[s.q] ?? ''} onChange={(e) => setQa({ ...qa, [s.q]: e.target.value })} />
            <div className="mt-1 text-right text-xs text-sub">{(qa[s.q] ?? '').length}자</div>
          </Card>
        ))}
      </div>

      <SectionTitle>자주 나오는 질문</SectionTitle>
      <input className={searchCls + ' mb-5'} placeholder="질문 검색" value={text} onChange={(e) => setText(e.target.value)} />
      <Tabs tabs={['전체', ...CATEGORIES] as const} value={cat} onChange={setCat} />
      <div className="space-y-3">
        {list.length === 0 && <Empty>해당하는 질문이 없습니다.</Empty>}
        {list.map((q) => (
          <Card key={q.id} className="!py-4">
            <div className="flex items-start justify-between gap-3">
              <button className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => setOpen(open === q.id ? null : q.id)}>
                <div className="mb-0.5 flex items-center gap-2"><Badge>{q.category}</Badge>{!q.seed && <Badge tone="blue">내가 추가</Badge>}{q.answer && <Badge tone="green">답변 있음</Badge>}</div>
                <div className="font-medium">{q.question}</div>
              </button>
              <label className="flex shrink-0 items-center gap-1 text-xs text-sub"><input type="checkbox" checked={q.prepared} onChange={(e) => update(q.id, { prepared: e.target.checked })} />준비 완료</label>
              {!q.seed && <button className="cursor-pointer text-sub hover:text-red-600" aria-label="삭제" onClick={() => remove(q.id)}><Trash2 size={15} /></button>}
            </div>
            {open === q.id && <textarea className={inputCls + ' mt-3'} rows={5} placeholder="내 답변 (실제 경험 기준)" value={q.answer} onChange={(e) => update(q.id, { answer: e.target.value })} />}
          </Card>
        ))}
      </div>
      <Card className="mt-6">
        <div className="mb-3 text-[15px] font-bold">실제 받은 질문 / 새 질문 추가</div>
        <div className="flex flex-wrap gap-2">
          <select className={inputCls + ' !w-40'} value={newQ.category} onChange={(e) => setNewQ({ ...newQ, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input className={inputCls + ' !w-auto flex-1'} placeholder="질문 내용" value={newQ.question} onChange={(e) => setNewQ({ ...newQ, question: e.target.value })} />
          <Btn kind="primary" disabled={!newQ.question.trim()} onClick={() => { add({ ...newQ, answer: '', prepared: false, seed: false }); setNewQ({ ...newQ, question: '' }) }}><Plus size={15} />추가</Btn>
        </div>
      </Card>
    </div>
  )
}
