import { PageHeader, Card, Badge, Empty } from '../components/ui'
import { usePublicData } from '../lib/publicData'

const name = (data: NonNullable<ReturnType<typeof usePublicData>>, id: string) => data.companies.find((c) => c.id === id)?.name ?? id

export default function Batch() {
  const data = usePublicData()
  if (!data) return <p className="text-sub">불러오는 중…</p>
  const last = data.batch.last
  if (!last) return <div><PageHeader title="배치 관리" /><Empty>아직 실행 기록이 없습니다. GitHub Actions의 "Collect jobs and company info"를 수동 실행하세요.</Empty></div>
  const hoursAgo = Math.round((Date.now() - new Date(last.at).getTime()) / 3600000)
  const stale = hoursAgo > 36
  const rows = [['공고 수집', last.jobs], ['인재상 수집', last.talent], ['채용 안내 변경 감지', last.watch]] as const
  return (
    <div>
      <PageHeader title="배치 관리" desc="GitHub Actions가 매일 07:00 KST(예약 지연 가능)에 공개 데이터를 수집해 저장소에 커밋하고 사이트를 다시 배포합니다." />
      {stale && <div className="mb-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700">마지막 수집이 {hoursAgo}시간 전입니다. 예약 실행이 멈췄을 수 있어요. 저장소 Actions 탭에서 수동 실행하세요. (데이터가 변하지 않은 날은 기록을 남기지 않아 오래돼 보일 수도 있습니다.)</div>}
      <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-5">
        {([['마지막 수집', last.at.slice(5, 16).replace('T', ' ')], ['신규 공고', last.totals.new], ['변경 공고', last.totals.changed], ['마감 처리', last.totals.closed], ['진행 중 공고', last.totals.open]] as const).map(([l, v]) => (
          <Card key={l} className="!p-5"><div className="text-sm text-sub">{l}</div><div className="mt-1 text-2xl font-bold">{v}</div></Card>))}
      </div>
      {rows.map(([title, st]) => (
        <section key={title} className="mb-8"><h2 className="mb-3 text-lg font-bold">{title}</h2>
          {Object.keys(st).length === 0 ? <p className="text-sm text-sub">이번 실행 대상이 아닙니다.</p> : (
            <div className="grid gap-3 md:grid-cols-2">{Object.entries(st).map(([id, s]) => (
              <div key={id} className="flex items-center justify-between rounded-2xl border border-line p-4 text-sm">
                <span className="font-semibold">{name(data, id)}</span>
                {s.ok ? <Badge tone="green">성공{'count' in s && s.count !== undefined ? ` · ${s.count}건` : ''}</Badge> : <span className="text-right"><Badge tone="red">실패</Badge><div className="mt-1 max-w-64 text-xs text-sub">{s.error}</div></span>}
              </div>))}</div>)}
        </section>))}
      <p className="text-xs text-sub">수집 원칙: robots.txt 준수 · 로그인/접근 제한 우회 안 함 · 공식 공개 채용 API 또는 공식 페이지만 사용 · 소스 하나가 실패해도 나머지는 계속 · 변경이 없으면 커밋하지 않음(멱등).</p>
    </div>
  )
}
