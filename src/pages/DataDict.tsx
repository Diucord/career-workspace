import { useMemo, useState } from 'react'
import { Copy } from 'lucide-react'
import { PageHeader, Tabs, Card, Badge, Btn, inputCls } from '../components/ui'
import { SectionTitle } from '../components/SectionTitle'
import { useDoc } from '../lib/store'
import { CATS, METRICS, PAIRS, QUERY_VERIFY, QUESTION_PARTS, SUSPECTS, TABLE_COMMENTS, TABLES, WORKSHEET_METRICS } from '../lib/dataDict'

const TABS = ['지표 사전', '질문 정의', '테이블 가이드', '워크시트'] as const
type Sheet = { tables: Record<string, string>; comments: Record<string, string>; metrics: Record<string, string>; q: Record<string, string>; ctx: string; tdesc: string }
const BLANK: Sheet = { tables: {}, comments: {}, metrics: {}, q: {}, ctx: '', tdesc: '' }

export default function DataDict() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('지표 사전')
  return (
    <div>
      <PageHeader title="데이터 사전" desc="SQL을 쓰기 전에 지표를 정의하는 법. 데이터 직무 면접과 AI에게 쿼리를 시킬 때 같은 기준으로 말하기 위한 사전입니다." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} />
      {tab === '지표 사전' && <Dictionary />}
      {tab === '질문 정의' && <Question />}
      {tab === '테이블 가이드' && <Tables />}
      {tab === '워크시트' && <Worksheet />}
    </div>
  )
}

function Dictionary() {
  const [cat, setCat] = useState<string>('전체')
  const [q, setQ] = useState('')
  const list = useMemo(() => METRICS.filter((m) => (cat === '전체' || m.cat === cat) && `${m.name} ${m.means}`.toLowerCase().includes(q.toLowerCase())), [cat, q])
  return (
    <div>
      <input className={inputCls + ' mb-4'} placeholder={`지표 ${METRICS.length}개 검색 (예: 리텐션, CAC)`} value={q} onChange={(e) => setQ(e.target.value)} />
      <Tabs tabs={['전체', ...CATS] as const} value={cat} onChange={setCat} />
      <div className="grid gap-5 md:grid-cols-2">
        {list.map((m) => (
          <Card key={m.name}>
            <div className="flex flex-wrap items-center gap-2"><b className="text-[16px]">{m.name}</b><Badge tone="blue">{m.cat}</Badge><Badge>{m.table}</Badge></div>
            <p className="mt-2 text-sm font-medium">{m.means}</p>
            <dl className="mt-4 space-y-3 text-sm">
              <Row k="계산" v={m.calc} /><Row k="왜 보나" v={m.why} /><Row k="함정" v={m.trap} warn />
            </dl>
          </Card>))}
      </div>
      {list.length === 0 && <p className="text-sm text-sub">검색 결과가 없습니다.</p>}
      <SectionTitle className="mt-12" desc="한 지표만 보면 속기 쉬워서, 반대편을 보여 주는 짝을 함께 봅니다.">짝 지표</SectionTitle>
      <Card className="!p-0 overflow-hidden">
        <table className="w-full text-sm"><thead className="bg-bg text-left text-[13px] text-sub"><tr><th className="px-5 py-3">지표</th><th className="px-5 py-3">함께 볼 지표</th><th className="px-5 py-3">이유</th></tr></thead>
          <tbody>{PAIRS.map(([a, b, c]) => <tr key={a} className="border-t border-line"><td className="px-5 py-3 font-semibold">{a}</td><td className="px-5 py-3">{b}</td><td className="px-5 py-3 text-sub">{c}</td></tr>)}</tbody></table>
      </Card>
      <SectionTitle className="mt-12" desc="숫자가 이상하면 쿼리를 다시 쓰기 전에 이 일곱 가지를 먼저 확인하세요.">숫자가 이상할 때 의심할 7가지</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">{SUSPECTS.map(([t, d], i) => (
        <Card key={t} className="!p-5"><div className="text-sm font-bold"><span className="mr-2 text-brand">{i + 1}</span>{t}</div><p className="mt-1.5 text-sm text-sub">{d}</p></Card>))}</div>
    </div>
  )
}
function Row({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return <div className="flex gap-3"><dt className={`w-14 shrink-0 text-[13px] font-semibold ${warn ? 'text-amber-700' : 'text-sub'}`}>{k}</dt><dd className="min-w-0 leading-relaxed">{v}</dd></div>
}

function Question() {
  const [s, setS] = useDoc<Sheet>('dataWorksheet', BLANK)
  const [copied, setCopied] = useState(false)
  const q = s.q ?? {}
  const def = QUESTION_PARTS.map((p) => `- ${p.label}: ${q[p.key]?.trim() || '(미입력)'}`).join('\n')
  const prompt = `[맥락]\n${s.ctx?.trim() || '(우리 회사가 무엇을 하는 서비스인지, 이 분석이 왜 필요한지)'}\n\n[테이블 설명]\n${s.tdesc?.trim() || '(테이블 이름, 한 행이 무엇인지, 주요 컬럼, 조인 키)'}\n\n[질문 정의]\n${def}\n\n[요청]\n위 정의대로 SQL을 작성해 줘. 정의에 없는 가정이 필요하면 쓰기 전에 먼저 물어봐. 쿼리 뒤에 아래를 답해 줘.\n${QUERY_VERIFY.map((v, i) => `${i + 1}. ${v}`).join('\n')}`
  return (
    <div>
      <SectionTitle desc="질문을 다섯 칸으로 쪼개면 AI와 동료가 같은 숫자를 만듭니다.">질문 정의 5칸</SectionTitle>
      <div className="space-y-4">{QUESTION_PARTS.map((p) => (
        <Card key={p.key} className="!p-5">
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><b className="text-[15px]">{p.label}</b>
            <span className="text-red-600">나쁜 예 · {p.bad}</span><span className="text-emerald-700">좋은 예 · {p.good}</span></div>
          <input className={inputCls} value={q[p.key] ?? ''} onChange={(e) => setS({ ...s, q: { ...q, [p.key]: e.target.value } })} placeholder="내 질문의 이 칸을 채우세요" />
        </Card>))}</div>
      <SectionTitle className="mt-12" desc="AI에게 쿼리를 시킬 때 붙여 넣는 틀입니다. 회사 내부 수치·고객 정보는 가린 뒤 사용하세요. 이 앱은 직접 전송하지 않습니다.">AI에게 쿼리 시키는 프롬프트</SectionTitle>
      <Card className="space-y-4">
        <label className="block text-sm"><span className="mb-1.5 block text-[13px] font-semibold text-sub">맥락</span><textarea className={inputCls} rows={2} value={s.ctx ?? ''} onChange={(e) => setS({ ...s, ctx: e.target.value })} /></label>
        <label className="block text-sm"><span className="mb-1.5 block text-[13px] font-semibold text-sub">테이블 설명</span><textarea className={inputCls} rows={3} value={s.tdesc ?? ''} onChange={(e) => setS({ ...s, tdesc: e.target.value })} /></label>
        <textarea readOnly className={inputCls + ' font-mono text-xs'} rows={14} value={prompt} />
        <Btn kind="primary" onClick={async () => { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 1500) }}><Copy size={15} />{copied ? '복사됨' : '프롬프트 복사'}</Btn>
      </Card>
    </div>
  )
}

function Tables() {
  return (
    <div>
      <SectionTitle desc="테이블 여섯 개만 알면 대부분의 지표를 어디서 만드는지 알 수 있습니다.">데이터 지도</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">{TABLES.map((t) => (
        <Card key={t.name} className="!p-5"><div className="font-mono text-[15px] font-bold text-brand">{t.name}</div><p className="mt-1 text-sm">{t.desc}</p>
          <p className="mt-3 text-sm text-sub"><b className="text-ink">여기서 만드는 지표</b> · {t.metrics}</p></Card>))}</div>
      <SectionTitle className="mt-12" desc="테이블마다 코멘트로 남겨 두면 AI도 사람도 같은 방식으로 읽습니다.">테이블 코멘트 6가지</SectionTitle>
      <Card className="!p-0 overflow-hidden"><table className="w-full text-sm"><tbody>
        {TABLE_COMMENTS.map((c, i) => <tr key={c.key} className="border-t border-line first:border-t-0"><td className="w-12 px-5 py-4 font-bold text-brand">{i + 1}</td><td className="px-2 py-4 font-semibold">{c.label}</td><td className="px-5 py-4 text-sub">{c.hint}</td></tr>)}
      </tbody></table></Card>
    </div>
  )
}

function Worksheet() {
  const [s, setS] = useDoc<Sheet>('dataWorksheet', BLANK)
  const set = (k: 'tables' | 'metrics' | 'comments', key: string, v: string) => setS({ ...s, [k]: { ...(s[k] ?? {}), [key]: v } })
  return (
    <div>
      <p className="mb-6 text-sm text-sub">브라우저 안에만 저장됩니다. 우리 회사(또는 지원하는 회사)의 실제 기준을 적어 두면 면접에서 "정의부터 말하는 사람"이 됩니다. 모르는 칸은 비워 두세요.</p>
      <SectionTitle>테이블 지도</SectionTitle>
      <div className="grid gap-4 md:grid-cols-2">{TABLES.map((t) => (
        <Card key={t.name} className="!p-5"><div className="mb-2 font-mono font-bold text-brand">{t.name}</div>
          <textarea className={inputCls} rows={3} placeholder="우리 회사에서는 실제 어떤 테이블·컬럼인가요?" value={s.tables?.[t.name] ?? ''} onChange={(e) => set('tables', t.name, e.target.value)} /></Card>))}</div>
      <SectionTitle className="mt-12">우리 회사 지표 정의</SectionTitle>
      <div className="space-y-4">{WORKSHEET_METRICS.map((n) => (
        <Card key={n} className="!p-5"><div className="mb-2 font-bold">{n}</div>
          <textarea className={inputCls} rows={3} placeholder="무엇을 세는지, 분모는 무엇인지, 기간과 시간대, 제외할 계정" value={s.metrics?.[n] ?? ''} onChange={(e) => set('metrics', n, e.target.value)} /></Card>))}</div>
    </div>
  )
}
