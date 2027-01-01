import { useState } from 'react'
import { Btn, inputCls } from './ui'
import { DateInput } from './DateInput'

export type FieldSpec = {
  key: string; label: string; required?: boolean; placeholder?: string; wide?: boolean
  type?: 'text' | 'date' | 'month' | 'number' | 'textarea' | 'tags' | 'select' | 'checkbox' | 'url'
  options?: string[]; rows?: number; hint?: string
}

type Rec = Record<string, unknown>

export function EntityForm({ fields, initial, onSubmit, onCancel, submitLabel = '저장' }: {
  fields: FieldSpec[]; initial: Rec; onSubmit: (v: Rec) => void; onCancel: () => void; submitLabel?: string
}) {
  const [v, setV] = useState<Rec>(initial)
  const [tagText, setTagText] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const f of fields) if (f.type === 'tags') o[f.key] = ((initial[f.key] as string[]) ?? []).join(', ')
    return o
  })
  const set = (k: string, val: unknown) => setV((p) => ({ ...p, [k]: val }))

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const out: Rec = { ...v }
    for (const f of fields) if (f.type === 'tags')
      out[f.key] = (tagText[f.key] ?? '').split(/[,\n]/).map((s) => s.trim()).filter(Boolean)
    onSubmit(out)
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-x-4 gap-y-5">
      {fields.map((f) => {
        const t = f.type ?? 'text'
        const wide = f.wide || t === 'textarea' || t === 'tags' || t === 'url'
        return (
          <label key={f.key} className={`block text-sm ${wide ? 'col-span-2' : 'col-span-2 sm:col-span-1'}`}>
            {t !== 'checkbox' && <span className="mb-1.5 block text-[13px] font-semibold text-sub">{f.label}{f.required && <b className="text-brand"> *</b>}</span>}
            {f.hint && t !== 'checkbox' && <span className="-mt-0.5 mb-1.5 block text-xs leading-relaxed text-[#98a2b3]">{f.hint}</span>}
            {t === 'textarea' ? (
              <textarea className={inputCls} rows={f.rows ?? 3} required={f.required} placeholder={f.placeholder}
                value={(v[f.key] as string) ?? ''} onChange={(e) => set(f.key, e.target.value)} />
            ) : t === 'tags' ? (
              <input className={inputCls} placeholder={f.placeholder ?? '쉼표로 구분 (예: Python, FastAPI)'}
                value={tagText[f.key] ?? ''} onChange={(e) => setTagText((p) => ({ ...p, [f.key]: e.target.value }))} />
            ) : t === 'select' ? (
              <select className={inputCls} value={(v[f.key] as string) ?? ''} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">선택 안 함</option>
                {f.options?.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : t === 'checkbox' ? (
              <span className="flex items-center gap-2 pt-6">
                <input type="checkbox" checked={!!v[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
                <span className="font-medium text-sub">{f.label}</span>
              </span>
            ) : t === 'date' || t === 'month' ? (
              <DateInput value={(v[f.key] as string) ?? ''} required={f.required} onChange={(x) => set(f.key, x)} />
            ) : (
              <input className={inputCls} type={t === 'url' ? 'url' : t} required={f.required} placeholder={f.placeholder}
                value={(v[f.key] as string | number) ?? ''}
                onChange={(e) => set(f.key, t === 'number' ? Number(e.target.value) : e.target.value)} />
            )}
          </label>
        )
      })}
      <div className="col-span-2 mt-4 flex justify-end gap-2">
        <Btn onClick={onCancel}>취소</Btn>
        <Btn kind="primary" type="submit">{submitLabel}</Btn>
      </div>
    </form>
  )
}
