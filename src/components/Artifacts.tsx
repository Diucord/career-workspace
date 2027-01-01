import { useRef, useState } from 'react'
import { Paperclip, Link2, Trash2, Download, ExternalLink } from 'lucide-react'
import { useCollection } from '../lib/store'
import { delFile, getFile, MAX_FILE, putFile } from '../lib/files'
import type { Artifact, Project } from '../lib/types'

const size = (n = 0) => (n > 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`)

// 프로젝트 산출물: 파일(이 브라우저에만 저장)과 링크(어디서나 열림)를 붙인다.
export function Artifacts({ project }: { project: Project }) {
  const { update } = useCollection<Project>('projects')
  const pick = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [link, setLink] = useState(false)
  const [lu, setLu] = useState(''); const [ln, setLn] = useState('')
  const list = project.artifacts ?? []
  const save = (a: Artifact[]) => update(project.id, { artifacts: a })

  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    const next = [...list]
    for (const f of Array.from(files)) {
      if (f.size > MAX_FILE) { alert(`${f.name}: 25MB를 넘어 올릴 수 없어요. 링크로 붙여 주세요.`); continue }
      const id = Math.random().toString(36).slice(2, 12)
      try { await putFile(id, f); next.push({ id, kind: 'file', name: f.name, size: f.size, mime: f.type }) }
      catch { alert(`${f.name}: 저장에 실패했어요. 브라우저 저장 공간을 확인하세요.`) }
    }
    save(next); setBusy(false)
    if (pick.current) pick.current.value = ''
  }
  async function open(a: Artifact) {
    if (a.kind === 'link') return window.open(a.url, '_blank', 'noopener')
    const b = await getFile(a.id)
    if (!b) return alert('이 브라우저에 파일이 없어요. 다른 기기에서 올린 파일은 옮겨지지 않습니다. 다시 올리거나 링크로 붙이세요.')
    const u = URL.createObjectURL(b)
    const el = document.createElement('a'); el.href = u; el.download = a.name; el.click()
    setTimeout(() => URL.revokeObjectURL(u), 5000)
  }
  async function remove(a: Artifact) {
    if (!confirm(`"${a.name}"을(를) 지울까요?`)) return
    if (a.kind === 'file') await delFile(a.id).catch(() => {})
    save(list.filter((x) => x.id !== a.id))
  }
  const addLink = () => {
    const url = lu.trim(); if (!/^https?:\/\//.test(url)) return alert('http:// 또는 https:// 로 시작하는 주소를 입력하세요.')
    save([...list, { id: Math.random().toString(36).slice(2, 12), kind: 'link', name: ln.trim() || url, url }]); setLu(''); setLn(''); setLink(false)
  }

  return (
    <div className="mt-3 border-t border-line pt-3">
      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs font-bold text-sub"><Paperclip size={13} />산출물 {list.length > 0 && `(${list.length})`}
        <button className="cursor-pointer rounded-lg bg-bg px-2.5 py-1 font-semibold text-ink hover:bg-[#eceef2]" onClick={() => pick.current?.click()} disabled={busy}>{busy ? '올리는 중…' : '파일 추가'}</button>
        <button className="cursor-pointer rounded-lg bg-bg px-2.5 py-1 font-semibold text-ink hover:bg-[#eceef2]" onClick={() => setLink((v) => !v)}>링크 추가</button>
        <input ref={pick} type="file" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} /></div>
      {link && <div className="mb-2 flex flex-wrap gap-2">
        <input className="min-w-[200px] flex-1 rounded-lg border border-line px-3 py-1.5 text-sm" placeholder="https://…" value={lu} onChange={(e) => setLu(e.target.value)} />
        <input className="w-40 rounded-lg border border-line px-3 py-1.5 text-sm" placeholder="이름 (선택)" value={ln} onChange={(e) => setLn(e.target.value)} />
        <button className="cursor-pointer rounded-lg bg-brand px-3 py-1.5 text-sm font-semibold text-white" onClick={addLink}>추가</button></div>}
      {list.length === 0 ? <p className="text-xs text-[#98a2b3]">아키텍처 그림, 보고서, 데모 영상 링크 등을 붙여 두세요.</p> : (
        <ul className="space-y-1">{list.map((a) => (
          <li key={a.id} className="flex items-center gap-2 rounded-lg bg-bg px-3 py-1.5 text-sm">
            {a.kind === 'link' ? <Link2 size={14} className="shrink-0 text-sub" /> : <Paperclip size={14} className="shrink-0 text-sub" />}
            <span className="min-w-0 flex-1 truncate">{a.name}{a.kind === 'file' && <span className="ml-2 text-xs text-sub">{size(a.size)}</span>}</span>
            <button className="cursor-pointer text-sub hover:text-ink" aria-label="열기" onClick={() => open(a)}>{a.kind === 'link' ? <ExternalLink size={15} /> : <Download size={15} />}</button>
            <button className="cursor-pointer text-sub hover:text-red-600" aria-label="삭제" onClick={() => remove(a)}><Trash2 size={15} /></button>
          </li>))}</ul>)}
      {list.some((a) => a.kind === 'file') && <p className="mt-1.5 text-xs text-[#98a2b3]">파일은 이 브라우저에만 저장됩니다(서버·깃허브로 올라가지 않음). 다른 기기에서도 보려면 링크로 붙이세요.</p>}
    </div>
  )
}
