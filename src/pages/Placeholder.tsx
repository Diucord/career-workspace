import { PageHeader, Card } from '../components/ui'

export default function Placeholder({ title, stage, items }: { title: string; stage: string; items: string[] }) {
  return (
    <div>
      <PageHeader title={title} desc={`${stage}에서 구현 예정입니다.`} />
      <Card><ul className="list-disc space-y-1 pl-5 text-sm text-sub">{items.map((i) => <li key={i}>{i}</li>)}</ul>
        <p className="mt-4 text-xs text-sub">외부 LLM 호출이나 서버 배치가 필요한 기능이라 계정·API 키 설정 후 연결합니다. 아직 동작하지 않습니다.</p></Card>
    </div>
  )
}
