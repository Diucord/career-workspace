import { Link } from 'react-router-dom'
import { PageHeader, Card, Badge, Btn, Empty, dday } from '../components/ui'
import { useCollection } from '../lib/store'
import { techMatch } from '../lib/match'
import type { Application, Job, Project } from '../lib/types'

export default function Recommend() {
  const jobs = useCollection<Job>('jobs')
  const apps = useCollection<Application>('applications')
  const { items: projects } = useCollection<Project>('projects')

  const ranked = jobs.items
    .filter((j) => !j.excluded && !apps.items.some((a) => a.jobId === j.id) && (j.alwaysOpen || (dday(j.deadline) ?? 0) >= 0))
    .map((j) => ({ j, m: techMatch(j, projects) }))
    .filter((x) => x.m.score !== null)
    .sort((a, b) => (b.m.score ?? 0) - (a.m.score ?? 0))

  return (
    <div>
      <PageHeader title="맞춤 추천 공고" desc="내 프로젝트 기술 스택과 공고 요구 기술의 일치율로 정렬합니다. 규칙 기반 계산이며 합격 확률이 아닙니다." />
      {projects.length === 0 ? <Empty>커리어 마스터에 프로젝트와 기술 스택을 먼저 입력하세요. <Link to="/career" className="text-brand">입력하러 가기</Link></Empty>
        : ranked.length === 0 ? <Empty>기술 스택이 입력된 미지원·진행 중 공고가 없습니다.</Empty> : (
          <div className="space-y-4">
            {ranked.map(({ j, m }) => (
              <Card key={j.id}>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm text-sub">{j.company}</div>
                    <div className="font-semibold">{j.title}</div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {m.matched.map((t) => <Badge key={t} tone="green">충족 {t}</Badge>)}
                      {m.missing.map((t) => <Badge key={t} tone="amber">보완 {t}</Badge>)}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <div className="text-2xl font-bold text-brand">{m.score}%</div>
                    <Btn onClick={() => jobs.update(j.id, { excluded: true })}>추천 제외</Btn>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
    </div>
  )
}
