// 로고: 파란 둥근 사각형 안의 'c'(열린 고리)와 마침표 점. "career."의 마침표를 형상화했다.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#3366ff" />
      <path d="M44 21.5A16 16 0 1 0 44 42.5" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      <circle cx="48" cy="46" r="4.5" fill="#fff" />
    </svg>
  )
}
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={30} />
      <span className="text-[19px] font-extrabold tracking-tight">career<span className="text-brand">.</span></span>
    </span>
  )
}
