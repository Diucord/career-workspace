# AGENTS.md
- 개인 채용·커리어 관리 앱. React + Vite + TypeScript + Tailwind v4. GitHub Pages 정적 배포 (HashRouter, base './').
- 데이터 계층은 src/lib/store.ts (현재 localStorage). Supabase 연결 시 이 파일만 교체한다.
- CRUD·검색·필터·일정은 결정론적 코드. LLM은 문서 작성/평가/분석에만 사용하고 키는 서버(Edge Function, Actions Secrets)에만 둔다.
- 존재하지 않는 경력·수치·통계를 임의로 생성하지 않는다. 대시보드는 사용자 입력 데이터만 표시한다.
- 개인정보·경력 원본·백업 파일을 저장소에 커밋하지 않는다.
- 면접 질문 시드(src/lib/seed.ts)는 일반 유형 정리이며 특정 기업 기출이 아니다.
