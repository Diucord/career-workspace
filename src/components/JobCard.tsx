import { Bookmark } from 'lucide-react'
import { Badge, CompanyThumb } from './ui'

const COLORS = ['#3366ff', '#00a86b', '#f59e0b', '#e5484d', '#7c5cfc', '#0ea5e9', '#14b8a6', '#ec4899']

// 원티드 공고 카드 구성: 큰 썸네일 → 제목 → 회사 → 위치 → 태그
export function JobCard({ company, title, meta, tags, matched = [], score, defense, top, isNew, changed, saved, href, onSave, onDetail }: {
  company: string; title: string; meta: string; tags: string[]; matched?: string[]; score?: number | null
  defense?: boolean; top?: boolean; isNew?: boolean; changed?: boolean; saved?: boolean; href: string; onSave?: () => void; onDetail?: () => void
}) {
  const h = [...company].reduce((a, c) => a + c.charCodeAt(0), 0)
  const color = COLORS[h % COLORS.length]
  return (
    <div className="group">
      <div className="relative overflow-hidden rounded-2xl" style={{ background: color + '14' }}>
        <a href={href} target="_blank" rel="noreferrer" className="flex aspect-[4/3] flex-col items-center justify-center gap-2 p-4 text-center transition group-hover:scale-[1.02]">
          <CompanyThumb name={company} size={72} />
          <span className="line-clamp-1 text-sm font-semibold" style={{ color }}>{company}</span>
        </a>
        <div className="absolute left-3 top-3 flex gap-1">{top && <Badge tone="blue">1순위</Badge>}{defense && <Badge tone="red">방산</Badge>}{isNew && <Badge tone="blue">NEW</Badge>}{changed && <Badge tone="amber">변경</Badge>}</div>
        {onSave && (
          <button aria-label="저장" onClick={onSave} className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/90 shadow-sm hover:bg-white">
            <Bookmark size={18} className={saved ? 'fill-brand text-brand' : 'text-[#667085]'} />
          </button>)}
        {score !== null && score !== undefined && <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2 py-1 text-xs font-bold text-brand">{score}% 일치</div>}
      </div>
      <div className="mt-3 flex items-center gap-2"><CompanyThumb name={company} size={22} /><span className="truncate text-sm font-semibold">{company}</span></div>
      <a href={href} target="_blank" rel="noreferrer" className="mt-1 block text-[16px] font-bold leading-snug hover:text-brand">{title}</a>
      <div className="mt-1 text-sm text-[#667085]">{meta}</div>
      {tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{tags.slice(0, 5).map((t) => <Badge key={t} tone={matched.includes(t) ? 'blue' : 'gray'}>{t}</Badge>)}</div>}
      {onDetail && <button onClick={onDetail} className="mt-2 cursor-pointer text-xs font-semibold text-sub hover:text-brand">공고 내용 보기</button>}
    </div>
  )
}
