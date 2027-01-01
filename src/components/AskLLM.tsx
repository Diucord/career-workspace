import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Btn, Modal, inputCls } from './ui'
import { askLLM, getKey, getModel } from '../lib/llm'

// 외부 전송 전에 보낼 내용을 그대로 보여 주고, 동의해야만 전송한다.
export function AskLLM({ title, prompt, onClose, apply }: { title: string; prompt: string; onClose: () => void; apply?: { label: string; run: (out: string) => string } }) {
  const [applied, setApplied] = useState('')
  const [text, setText] = useState(prompt)
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)
  const [out, setOut] = useState('')
  const [err, setErr] = useState('')
  const hasKey = !!getKey()
  const send = async () => {
    setBusy(true); setErr(''); setOut('')
    try { setOut(await askLLM(text)) } catch (e) { setErr((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-4">
        {!hasKey && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">API 키가 없습니다. <Link to="/settings" className="font-semibold underline">환경 설정</Link>에서 입력하면 바로 실행할 수 있어요. 키가 없어도 아래 내용을 복사해 다른 AI에 붙여 넣을 수 있습니다.</p>}
        <div>
          <div className="mb-1 text-sm font-semibold text-sub">전송될 내용 (수정 가능)</div>
          <textarea className={inputCls + ' font-mono text-xs'} rows={12} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={ok} onChange={(e) => setOk(e.target.checked)} />
          위 내용이 Anthropic API({getModel()})로 전송되는 것에 동의합니다. 회사 내부 수치·고객사명은 가린 상태인지 확인했습니다.</label>
        <div className="flex gap-2">
          <Btn kind="primary" disabled={!hasKey || !ok || busy} onClick={send}>{busy ? '요청 중…' : 'LLM에게 보내기'}</Btn>
          <Btn onClick={() => navigator.clipboard.writeText(text)}>복사만 하기</Btn>
        </div>
        {err && <p className="text-sm text-red-600">{err}</p>}
        {out && <div className="rounded-2xl bg-bg p-4"><div className="mb-2 flex items-center justify-between text-sm font-semibold text-sub">응답
          <button className="cursor-pointer text-xs text-brand" onClick={() => navigator.clipboard.writeText(out)}>복사</button></div>
          <div className="whitespace-pre-wrap text-sm leading-7">{out}</div>
          {apply && <div className="mt-3 flex items-center gap-3"><Btn kind="primary" onClick={() => setApplied(apply.run(out))}>{apply.label}</Btn>{applied && <span className="text-sm text-brand">{applied}</span>}</div>}
          <p className="mt-3 border-t border-line pt-2 text-xs text-sub">AI가 쓴 응답입니다. 사실 확인 없이 이력서에 그대로 옮기지 마세요. 합격 가능성 판단이 아닙니다.</p></div>}
      </div>
    </Modal>
  )
}
