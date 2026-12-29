# Career Workspace

개인 채용·커리어 관리 도구. 경력을 직접 입력하고, 공고·지원 현황·이력서/경력기술서·면접 준비를 한곳에서 관리한다.

## 현재 구현 (MVP 1차)
| 영역 | 상태 |
|---|---|
| 커리어 마스터 (기본정보·재직·프로젝트·학력·수상/자격) 직접 입력 폼 | 동작 |
| 회사 마스터, 채용 공고(탭·검색·D-day·기술 일치율), 지원 현황(칸반/테이블, 이력) | 동작 |
| 맞춤 추천(기술 스택 일치율 규칙 기반) | 동작 |
| 이력서·경력기술서 자동 구성, 기업별 프로젝트 선택, 스냅샷/제출본 잠금, 인쇄(PDF) | 동작 |
| 스킬 관리(21개 목록, ai_tell_checker 규칙 검수 실행), 자기소개서 글자 수 + AI 티 검사, 면접 질문 은행(자문자답 5 + 질문 52개), 일정·할 일, 백업/복원 | 동작 |
| Supabase 인증·DB, 공고 자동 수집 배치, LLM 기능(HR 평가·문체 개선 등), 포트폴리오 | 미구현 |

데이터는 브라우저 localStorage에 저장된다. 설정 > 백업으로 JSON 내보내기를 주기적으로 할 것.

## 실행
```
npm install
npm run dev
npm run build
```

## 배포 (GitHub Pages)
1. GitHub에 `career-workspace` 저장소 생성 후 push
2. Settings > Pages > Source: GitHub Actions
3. main에 push하면 `.github/workflows/deploy.yml`이 빌드·배포

무료 Pages는 공개 저장소가 필요하다. 소스 코드만 올리고 개인 데이터는 저장소에 넣지 않는다.

## 환경변수
`.env.example` 참고. 프론트엔드에는 Supabase anon key만 사용한다.
