import { useRef, useState } from 'react'
import { Download, Upload, Trash2 } from 'lucide-react'
import { PageHeader, Card, Btn } from '../components/ui'
import { exportAll, importAll, clearAll } from '../lib/store'

export default function Settings() {
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  return (
    <div>
      <PageHeader title="환경 설정" />
      <Card className="mb-4">
        <h3 className="font-bold">백업·복원</h3>
        <p className="mt-1 text-sm text-sub">데이터는 이 브라우저(localStorage)에만 저장됩니다. 브라우저 데이터를 지우면 사라지므로 주기적으로 백업하세요. 백업 파일에는 개인정보가 들어 있으니 GitHub에 올리지 마세요.</p>
        <div className="mt-3 flex gap-2">
          <Btn onClick={() => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(new Blob([exportAll()], { type: 'application/json' }))
            a.download = `career-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
          }}><Download size={15} />내보내기</Btn>
          <Btn onClick={() => file.current?.click()}><Upload size={15} />가져오기</Btn>
          <Btn kind="danger" onClick={() => { if (confirm('모든 데이터를 삭제합니다. 계속할까요?')) { clearAll(); setMsg('삭제했습니다.') } }}><Trash2 size={15} />전체 삭제</Btn>
          <input ref={file} type="file" accept="application/json" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return
            try { importAll(await f.text()); setMsg('가져오기 완료') } catch (err) { setMsg('실패: ' + (err as Error).message) }
            e.target.value = ''
          }} />
        </div>
        {msg && <p className="mt-2 text-sm text-brand">{msg}</p>}
      </Card>
      <Card><h3 className="font-bold">연동 예정</h3>
        <p className="mt-1 text-sm text-sub">Supabase(인증·DB·Storage), GitHub Actions 배치, LLM Provider는 계정·키 설정 후 연결합니다. 설정 방법은 README를 참고하세요.</p></Card>
    </div>
  )
}
