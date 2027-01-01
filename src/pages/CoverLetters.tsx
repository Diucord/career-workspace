import { useState } from 'react'
import { PageHeader, Badge, Btn, Modal } from '../components/ui'
import { FirstSentenceReport } from '../components/FirstSentenceReport'
import { AiTellReport } from '../components/AiTellReport'
import { CollectionManager } from '../components/CollectionManager'
import type { FieldSpec } from '../components/EntityForm'
import type { CoverLetter } from '../lib/types'
import { today } from '../components/ui'

const fields: FieldSpec[] = [
  { key: 'company', label: '기업', required: true }, { key: 'limit', label: '최대 글자 수(공백 포함)', type: 'number' },
  { key: 'question', label: '문항', type: 'textarea', required: true, rows: 2 },
  { key: 'answer', label: '답변', type: 'textarea', rows: 10 },
]
export default function CoverLetters() {
  const [check, setCheck] = useState<CoverLetter | null>(null)
  const [first, setFirst] = useState<CoverLetter | null>(null)
  return (
    <div>
      <PageHeader title="자기소개서" desc="문항별 답변을 작성하고 글자 수(공백 포함/제외)를 확인합니다." />
      <CollectionManager<CoverLetter> storeKey="coverLetters" label="문항" fields={fields}
        blank={{ company: '', question: '', limit: 1000, answer: '', updatedAt: today() }}
        extraActions={(c) => <><Btn onClick={() => setFirst(c)}>첫 문장 점검</Btn><Btn onClick={() => setCheck(c)}>AI 티 검사</Btn></>}
        render={(c) => {
          const withSp = c.answer.length, noSp = c.answer.replace(/\s/g, '').length
          return (<>
            <div className="flex items-center gap-2"><b>{c.company}</b>
              <Badge tone={c.limit && withSp > c.limit ? 'red' : 'blue'}>{withSp}{c.limit ? ` / ${c.limit}` : ''}자</Badge>
              <span className="text-xs text-sub">공백 제외 {noSp}자</span></div>
            <p className="mt-1 text-sm font-medium">{c.question}</p>
            {c.answer && <p className="mt-2 whitespace-pre-wrap text-sm text-sub line-clamp-4">{c.answer}</p>}
          </>)
        }} />
      {first && <Modal title={`첫 문장 점검 - ${first.company}`} onClose={() => setFirst(null)}><FirstSentenceReport answer={first.answer} question={first.question} company={first.company} /></Modal>}
      {check && <Modal title={`AI 티 검사 - ${check.company}`} onClose={() => setCheck(null)}><AiTellReport text={check.answer} /></Modal>}
    </div>
  )
}
