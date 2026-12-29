import { Link } from 'react-router-dom'
import { Badge } from './ui'
import { checkStructure } from '../lib/skills/structure'
import { useCollection, useDoc } from '../lib/store'
import type { Profile, Project } from '../lib/types'

export function StructureReport() {
  const { items } = useCollection<Project>('projects')
  const [profile] = useDoc<Profile>('profile', { name: '', email: '', phone: '', links: '', summary: '' })
  const r = checkStructure(items, profile)
  const Row = ({ level, msg }: { level: 'warn' | 'info'; msg: string }) => (
    <li className="flex gap-2 text-sm"><Badge tone={level === 'warn' ? 'amber' : 'gray'}>{level === 'warn' ? '보완' : '참고'}</Badge><span>{msg}</span></li>)
  return (
    <div className="space-y-4">
      <div className="text-sm text-sub">보완 필요 {r.warnCount}건 · 프로젝트 {items.length}개. 내용의 사실 여부는 판단하지 않고, 비었거나 나열식인 칸만 알려 줍니다. <Link to="/career" className="font-semibold text-brand">커리어 마스터에서 수정 →</Link></div>
      <div><div className="mb-1.5 font-semibold">상단 요약</div><ul className="space-y-1.5">{r.profile.length ? r.profile.map((x, i) => <Row key={i} {...x} />) : <li className="text-sm text-sub">문제 없음</li>}</ul></div>
      {r.projects.length === 0 && <p className="text-sm text-sub">입력된 프로젝트가 없습니다.</p>}
      {r.projects.map((c) => (
        <div key={c.project.id}><div className="mb-1.5 font-semibold">{c.project.name}</div>
          <ul className="space-y-1.5">{c.issues.length ? c.issues.map((x, i) => <Row key={i} {...x} />) : <li className="text-sm text-emerald-700">구조 점검 통과</li>}</ul></div>))}
    </div>
  )
}
