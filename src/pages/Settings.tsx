import { useRef, useState } from 'react'
import { Download, Upload, Trash2 } from 'lucide-react'
import { PageHeader, Card, Btn, inputCls } from '../components/ui'
import { DEFAULT_MODEL, getKey, getModel, setKey, setModel } from '../lib/llm'
import { useSyncExternalStore } from 'react'
import { cloudConfigured, cloudState, cloudSubscribe, pullAll, pushAll, signIn, signOut } from '../lib/cloud'
import { exportAll, importAll, clearAll, useDoc } from '../lib/store'

export default function Settings() {
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [key, setKeyV] = useState(getKey()); const [model, setModelV] = useState(getModel() === DEFAULT_MODEL ? '' : getModel())
  const cs = useSyncExternalStore(cloudSubscribe, cloudState)
  const [em, setEm] = useState(''); const [pw, setPw] = useState(''); const [cmsg, setCmsg] = useState('')
  const [ui, setUi] = useDoc<{ scale: number }>('ui', { scale: 100 })
  return (
    <div>
      <PageHeader title="환경 설정" />
      <Card className="mb-5">
        <h3 className="text-[15px] font-bold">화면 글자 크기</h3>
        <p className="mt-1 text-sm text-sub">앱 전체의 글자와 여백이 함께 커지거나 작아집니다. 이력서 글자 크기는 이력서 편집 화면에서 따로 조절해요.</p>
        <div className="mt-4 flex gap-2">{[[90, '작게'], [100, '보통'], [112, '크게'], [125, '아주 크게']].map(([v, l]) => (
          <Btn key={v} kind={ui.scale === v ? 'primary' : 'ghost'} onClick={() => setUi({ scale: v as number })}>{l}</Btn>))}</div>
      </Card>
      <Card className="mb-5">
        <h3 className="text-[15px] font-bold">클라우드 저장 (Supabase)</h3>
        {!cloudConfigured ? <p className="mt-1 text-sm text-sub">아직 연결되지 않았습니다. 지금은 이 브라우저에만 저장돼요. supabase/schema.sql 실행 후 cloudConfig.ts에 URL과 anon 키를 넣으면 켜집니다.</p> : cs.email ? (
          <>
            <p className="mt-1 text-sm text-sub">{cs.email} 로그인됨 · {cs.status === 'ok' ? `동기화됨 ${cs.at ?? ''}` : cs.status === 'syncing' ? '동기화 중…' : `오류: ${cs.msg ?? ''}`}. 저장하면 자동으로 클라우드에도 올라가고, 다른 브라우저에서 로그인하면 같은 데이터가 보여요.</p>
            <div className="mt-3 flex gap-2">
              <Btn onClick={async () => { await pushAll(); setCmsg('이 브라우저의 데이터를 클라우드에 올렸어요') }}>지금 올리기</Btn>
              <Btn onClick={async () => { const n = await pullAll(true); setCmsg(`${n}개 항목을 클라우드에서 가져왔어요`); if (n) setTimeout(() => location.reload(), 600) }}>클라우드에서 덮어쓰기</Btn>
              <Btn onClick={() => signOut()}>로그아웃</Btn>
            </div>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-sub">Supabase에서 만든 본인 계정으로 로그인하세요. 로그인 정보는 앱이 저장하지 않습니다.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input className={inputCls + ' max-w-[240px]'} placeholder="이메일" value={em} onChange={(e) => setEm(e.target.value)} />
              <input className={inputCls + ' max-w-[200px]'} type="password" placeholder="비밀번호" value={pw} onChange={(e) => setPw(e.target.value)} />
              <Btn kind="primary" onClick={async () => { setCmsg((await signIn(em, pw)) || ''); setPw('') }}>로그인</Btn>
            </div>
          </>
        )}
        {cmsg && <p className="mt-2 text-sm text-brand">{cmsg}</p>}
      </Card>
      <Card className="mb-5">
        <h3 className="text-[15px] font-bold">백업·복원</h3>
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
      <Card className="mb-5">
        <h3 className="text-[15px] font-bold">LLM 연결 (내 API 키)</h3>
        <p className="mt-1 text-sm text-sub">Anthropic API 키를 입력하면 면접관 검토·기업별 지원 전략·이력서 생성 프롬프트를 앱에서 바로 실행할 수 있어요. 키는 이 브라우저에만 저장되며 백업 파일·GitHub·배포 파일에 들어가지 않습니다. 전송 전에는 항상 보낼 내용을 보여 주고 동의를 받습니다. 호출 비용은 본인 키의 사용량으로 청구됩니다.</p>
        <div className="mt-3 grid gap-2 md:grid-cols-[1fr_220px_auto]">
          <input type="password" autoComplete="off" className={inputCls} placeholder="sk-ant-..." value={key} onChange={(e) => setKeyV(e.target.value)} />
          <input className={inputCls} placeholder={`모델 (기본 ${DEFAULT_MODEL})`} value={model} onChange={(e) => setModelV(e.target.value)} />
          <div className="flex gap-2"><Btn kind="primary" onClick={() => { setKey(key); setModel(model); setMsg(key ? 'LLM 키를 저장했습니다.' : '키를 삭제했습니다.') }}>저장</Btn>
            <Btn onClick={() => { setKey(''); setKeyV(''); setMsg('키를 삭제했습니다.') }}>삭제</Btn></div>
        </div>
        <p className="mt-2 text-xs text-amber-700">공용 PC에서는 사용 후 키를 삭제하세요. 브라우저에 저장된 키는 이 사이트에서 실행되는 코드가 읽을 수 있습니다.</p>
      </Card>
      <Card><h3 className="text-[15px] font-bold">연동 예정</h3>
        <p className="mt-1 text-sm text-sub">Supabase(인증·DB·Storage)는 계정 설정 후 연결합니다. 합격 후기 수집은 GitHub Secrets에 네이버·카카오 검색 API 키를 넣으면 자동으로 켜집니다. 설정 방법은 README를 참고하세요.</p></Card>
    </div>
  )
}
