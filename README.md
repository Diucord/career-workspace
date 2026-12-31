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

## 자동 수집 (GitHub Actions)
`.github/workflows/collect.yml`이 매일 07:00 KST(예약 지연 가능)에 `scripts/collect.py`를 실행하고, 변경된 `public/data/*.json`을 커밋한 뒤 사이트를 다시 배포한다.

| 대상 | 방식 |
|---|---|
| Anduril, Palantir, Anthropic, OpenAI, Amazon(한국) | 공개 채용 API(Greenhouse/Lever/Ashby/amazon.jobs) |
| 한화에어로스페이스·한화시스템·LIG·한화오션·SK | 공식 인재상 페이지 본문 발췌 + 채용 안내 페이지 변경 감지 |
| 네이버·카카오·삼성·LG·현대차·KT·쿠팡·KAI·현대로템·ADD | 링크만 제공. 공식 사이트가 JS 렌더링·접근 권한 검증을 쓰거나 공개 API가 없어 자동 수집하지 않음 |

원칙: robots.txt 준수, 로그인·접근 제한 우회 금지, 출처 URL과 수집일 저장, 소스별 장애 격리, 변경 없으면 커밋하지 않음.
기업을 추가하려면 `scripts/companies.json`을 수정한다. 로컬 실행: `pip install -r scripts/requirements.txt && python scripts/collect.py`

## LLM 연결 · 합격 후기 수집

- **LLM**: 환경 설정에 본인 Anthropic API 키를 넣으면 면접관 검토·지원 전략·이력서 프롬프트를 앱에서 바로 실행합니다. 키는 브라우저 localStorage에만 저장되고 백업·저장소·배포 파일에 들어가지 않으며, 전송 전 내용 확인과 동의를 거칩니다.
- **합격 후기 링크**: GitHub 저장소 Settings > Secrets에 `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`(네이버 개발자센터, 앱에 "검색" API 사용 설정), `KAKAO_REST_API_KEY`(카카오 개발자, 앱이 정지 상태가 아니어야 함)를 넣으면 매일 07시 배치가 블로그 검색 API로 제목·링크·요약 일부만 수집해 `public/data/reviews.json`에 저장합니다. 본문 크롤링은 하지 않습니다. 키가 없으면 건너뜁니다.
- 로컬 실행: `NAVER_CLIENT_ID=... NAVER_CLIENT_SECRET=... python scripts/collect.py reviews`
