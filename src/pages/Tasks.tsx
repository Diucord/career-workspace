import { useState } from 'react'
import { DateInput } from '../components/DateInput'
import { Trash2 } from 'lucide-react'
import { SectionTitle } from '../components/SectionTitle'
import { PageHeader, Card, Badge, Btn, Empty, inputCls, today, dday } from '../components/ui'
import { useCollection } from '../lib/store'
import type { Application, Job, Task } from '../lib/types'

export default function Tasks() {
  const { items, add, update, remove } = useCollection<Task>('tasks')
  const jobs = useCollection<Job>('jobs').items
  const apps = useCollection<Application>('applications').items
  const [title, setTitle] = useState(''); const [due, setDue] = useState('')

  const events = [
    ...jobs.filter((j) => !j.alwaysOpen && j.deadline && (dday(j.deadline) ?? -1) >= 0).map((j) => ({ date: j.deadline, text: `[마감] ${j.company} ${j.title}` })),
    ...apps.filter((a) => a.nextDate).map((a) => ({ date: a.nextDate, text: `[${a.stage}] ${a.company} ${a.nextNote}` })),
  ].sort((a, b) => a.date.localeCompare(b.date))

  return (
    <div>
      <PageHeader title="일정 및 할 일" desc="공고 마감과 전형 일정은 자동으로 모이고, 할 일은 직접 추가합니다." />
      <Card className="mb-10">
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { add({ title: title.trim(), due, done: false }); setTitle(''); setDue('') } }}>
          <input className={inputCls + ' !w-auto flex-1'} placeholder="할 일" value={title} onChange={(e) => setTitle(e.target.value)} />
          <DateInput className="w-48" value={due} onChange={setDue} />
          <Btn kind="primary" type="submit">추가</Btn>
        </form>
      </Card>
      <div className="grid gap-10 md:grid-cols-2">
        <div>
          <SectionTitle>할 일</SectionTitle>
          {items.length === 0 ? <Empty>할 일이 없습니다.</Empty> : (
            <div className="space-y-3">
              {[...items].sort((a, b) => Number(a.done) - Number(b.done) || (a.due || '9').localeCompare(b.due || '9')).map((t) => (
                <Card key={t.id} className="!py-4">
                  <div className="flex items-center gap-3">
                    <input type="checkbox" checked={t.done} onChange={(e) => update(t.id, { done: e.target.checked })} />
                    <span className={`flex-1 text-sm ${t.done ? 'text-sub line-through' : ''}`}>{t.title}</span>
                    {t.due && <Badge tone={!t.done && t.due < today() ? 'red' : 'gray'}>{t.due}</Badge>}
                    <button className="cursor-pointer text-sub hover:text-red-600" aria-label="삭제" onClick={() => remove(t.id)}><Trash2 size={15} /></button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
        <div>
          <SectionTitle>다가오는 일정</SectionTitle>
          {events.length === 0 ? <Empty>예정된 일정이 없습니다.</Empty> : (
            <div className="space-y-3">{events.map((e, i) => <Card key={i} className="!py-4 text-sm"><b className="mr-2">{e.date}</b>{e.text}</Card>)}</div>
          )}
        </div>
      </div>
    </div>
  )
}
