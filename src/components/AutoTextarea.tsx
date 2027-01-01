import { useLayoutEffect, useRef } from 'react'

// 내용 길이에 맞춰 높이가 늘어나는 입력칸. 안쪽 스크롤이 생기지 않는다.
export function AutoTextarea({ value, rows, ...rest }: { value: string; rows: number } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'rows'>) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])
  return <textarea ref={ref} rows={rows} value={value} style={{ overflow: 'hidden', resize: 'none' }} {...rest} />
}

