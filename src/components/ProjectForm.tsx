import { useState } from 'react'
import { Wand2 } from 'lucide-react'
import { AutoTextarea } from './AutoTextarea'
import { DateInput } from './DateInput'
import { TextPolish } from './TextPolish'
import { Btn, inputCls } from './ui'
import type { Project } from '../lib/types'

// 프로젝트 수정 화면: 경력기술서의 "프로젝트 상세" 표와 같은 순서·같은 칸 이름으로 입력한다.
type V = Record<string, unknown>
const SIDE = 'w-full md:w-[130px] shrink-0 bg-[#f2f4f7] px-3 py-3 text-center text-[13px] font-bold flex items-center justify-center'
const BAR = 'bg-[#f2f4f7] px-3 py-2 text-center text-[13px] font-bold border-t border-[#98a2b3]'
const ROW = 'flex flex-col md:flex-row border-t border-[#98a2b3]'

// 컴포넌트 밖에 둬야 글자를 칠 때마다 칸이 새로 만들어져 커서를 잃는 일이 없다
function Area({ v, set, onPolish, k, label, rows = 3, ph }: { v: V; set: (k: string, x: unknown) => void; onPolish: (p: { key: string; label: string }) => void; k: string; label: string; rows?: number; ph?: string }) {
  return (
    <div className="relative">
      <AutoTextarea className={inputCls + ' text-sm'} rows={rows} placeholder={ph} value={(v[k] as string) ?? ''} onChange={(e) => set(k, e.target.value)} />
      <button type="button" className="absolute right-2 top-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-dark" onClick={() => onPolish({ key: k, label })}><Wand2 size={11} />다듬기</button>
    </div>)
}

export function ProjectForm({ initial, companies, onSubmit, onCancel }: {
  initial: V; companies: string[]; onSubmit: (v: V) => void; onCancel: () => void
}) {
  const [v, setV] = useState<V>(initial)
  const [tags, setTags] = useState(((initial.techStack as string[]) ?? []).join(', '))
  const [polish, setPolish] = useState<{ key: string; label: string } | null>(null)
  const s = (k: string) => (v[k] as string) ?? ''
  const set = (k: string, x: unknown) => setV((p) => ({ ...p, [k]: x }))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!s('name').trim()) return alert('프로젝트명을 입력하세요.')
    onSubmit({ ...v, techStack: tags.split(/[,\n]/).map((x) => x.trim()).filter(Boolean) })
  }

  return (
    <form onSubmit={submit} className="text-sm">
      <div className="overflow-hidden border border-[#98a2b3]">
        <div className="space-y-2 bg-[#1d2433] px-4 py-3">
          <input className="w-full rounded-lg bg-white/10 px-3 py-2 text-center font-bold text-white outline-none placeholder:text-white/40 focus:bg-white/20" placeholder="프로젝트명 (예: KT Enterprise B2B AX 프로젝트)" value={s('name')} onChange={(e) => set('name', e.target.value)} />
          <input className="w-full rounded-lg bg-white/10 px-3 py-2 text-center font-bold text-white outline-none placeholder:text-white/40 focus:bg-white/20" placeholder="부제 (예: Account Plan AI Agent 설계·개발)" value={s('subtitle')} onChange={(e) => set('subtitle', e.target.value)} />
        </div>
        <div className={ROW}>
          <div className={SIDE}>진행 기간</div>
          <div className="flex flex-1 items-center gap-2 p-3"><div className="flex-1"><DateInput value={s('start')} onChange={(x) => set('start', x)} /></div><span>~</span><div className="flex-1"><DateInput value={s('end')} onChange={(x) => set('end', x)} /></div></div>
        </div>
        <div className={ROW}>
          <div className={SIDE}>소속·발주</div>
          <div className="flex-1 space-y-2 p-3">
            <AutoTextarea className={inputCls + ' text-sm'} rows={2} placeholder={'㈜회사명 / KT ds\nClient: KT Enterprise'} value={s('client')} onChange={(e) => set('client', e.target.value)} />
            <div className="grid gap-2 sm:grid-cols-2">
              <select className={inputCls + ' text-sm'} value={s('company')} onChange={(e) => set('company', e.target.value)}>
                <option value="">재직 회사 선택 (이력서 경력과 연결)</option>{companies.map((c) => <option key={c}>{c}</option>)}</select>
              <input className={inputCls + ' text-sm'} placeholder="역할·직책 (카드에 표시)" value={s('role')} onChange={(e) => set('role', e.target.value)} />
            </div></div>
        </div>
        <div className={ROW}><div className={SIDE}>프로젝트 개요</div><div className="flex-1 p-3"><Area v={v} set={set} onPolish={setPolish} k="summary" label="프로젝트 개요" rows={5} ph="문단은 빈 줄로 나눕니다." /></div></div>
        <div className={ROW}><div className={SIDE}>기술 스택 및 환경</div>
          <div className="flex-1 space-y-2 p-3"><Area v={v} set={set} onPolish={setPolish} k="stackDetail" label="기술 스택 및 환경" rows={4} ph={'- **Backend**: Python, FastAPI\n- **DevOps**: Azure, Argo CD'} />
            <input className={inputCls + ' text-sm'} placeholder="칩으로 보일 기술 (쉼표로 구분)" value={tags} onChange={(e) => setTags(e.target.value)} /></div></div>
        <div className={ROW}><div className={SIDE}>담당 범위</div>
          <div className="flex-1 space-y-2 p-3"><Area v={v} set={set} onPolish={setPolish} k="contribution" label="담당 범위" rows={3} />
            <input className={inputCls + ' text-sm'} placeholder="핵심 기술 역량 (· 로 구분해 한 줄)" value={s('coreSkills')} onChange={(e) => set('coreSkills', e.target.value)} /></div></div>
        <div className={BAR}>핵심 성과 (Key Results)</div>
        <div className="p-3"><Area v={v} set={set} onPolish={setPolish} k="achievements" label="핵심 성과" rows={5} ph={'- **제목**: 내용'} /></div>
        <div className={BAR}>주요 업무 및 기술적 기여 (Core Contributions)</div>
        <div className="p-3"><Area v={v} set={set} onPolish={setPolish} k="contributions" label="주요 업무 및 기술적 기여" rows={10} ph={'① 큰 제목\n- **소제목**: 내용\n  - 하위 항목'} />
          <p className="mt-1 text-xs text-[#98a2b3]">"① 제목" 줄 아래에 "- " 항목, 두 칸 들여 쓰면 하위 항목이 됩니다. **굵게** 표시는 ** 로 감쌉니다.</p></div>
      </div>

      <details className="mt-4 rounded-xl border border-line p-4">
        <summary className="cursor-pointer text-[13px] font-bold text-sub">보조 항목 (경력기술서 표에는 나오지 않음)</summary>
        <div className="mt-3 space-y-3">
          {([['problem', '기술적 문제'], ['solution', '설계·구현 방향과 의사결정'], ['lesson', '레슨런'], ['evidence', '증빙 (링크·산출물)']] as const).map(([k, l]) => (
            <div key={k}><div className="mb-1 text-[13px] font-semibold text-sub">{l}</div><Area v={v} set={set} onPolish={setPolish} k={k} label={l} rows={2} /></div>))}
          <div className="text-[13px] font-semibold text-sub">한 줄 요약</div>
          <input className={inputCls + ' text-sm'} placeholder="① 어떤 회사인가" value={s('oneDomain')} onChange={(e) => set('oneDomain', e.target.value)} />
          <input className={inputCls + ' text-sm'} placeholder="② 무엇을 했나" value={s('oneWhat')} onChange={(e) => set('oneWhat', e.target.value)} />
          <input className={inputCls + ' text-sm'} placeholder="③ 무엇이 달라졌나" value={s('oneResult')} onChange={(e) => set('oneResult', e.target.value)} />
          <Area v={v} set={set} onPolish={setPolish} k="oneLine" label="한 줄 요약 최종본" rows={2} ph="①②③을 합친 최종본. 비워 두면 세 칸을 이어 붙여 보여 줍니다." />
          <label className="flex items-center gap-2"><input type="checkbox" checked={!!v.isPublic} onChange={(e) => set('isPublic', e.target.checked)} />공개용 포트폴리오에 포함 가능</label>
        </div>
      </details>

      <div className="mt-5 flex justify-end gap-2"><Btn onClick={onCancel}>취소</Btn><Btn kind="primary" type="submit">저장</Btn></div>
      {polish && <TextPolish label={polish.label} value={s(polish.key)} onApply={(x) => set(polish.key, x)} onClose={() => setPolish(null)} />}
    </form>
  )
}

export type { Project }
