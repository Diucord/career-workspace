import type { ReactNode } from 'react'

// 모든 페이지의 섹션 제목: 같은 크기·간격·설명 스타일
export function SectionTitle({ children, desc, action, className = '' }: { children: ReactNode; desc?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={`mb-6 flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div>
        <h2 className="text-xl font-bold tracking-tight">{children}</h2>
        {desc && <p className="mt-1 text-sm text-sub">{desc}</p>}
      </div>
      {action}
    </div>
  )
}
