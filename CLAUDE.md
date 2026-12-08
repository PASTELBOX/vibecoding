# 프로젝트: 맛로그 (맛집 탐방 커뮤니티)

## 나에 대해

- 프론트엔드(React)는 익숙하고, 백엔드는 학습 중인 취업 준비생이다.
- 코드를 바꾸기 전에 무엇을 왜 바꾸는지 먼저 설명해 줘.
- 새로운 백엔드 개념이 나오면 한두 문장으로 짚어 줘.

## 기준 문서

- API 명세: docs/openapi.yaml (모든 API는 이 명세를 따른다. 바꿀 때는 명세부터)
- ERD: docs/erd.md

## 기술 스택

- Frontend: React + TypeScript (Vite), Tailwind, shadcn/ui, TanStack Query
- Backend: Node.js + Hono + TypeScript (1주 차 모듈러 모놀리스 → 2주 차 MSA)
- DB: PostgreSQL(Neon) + Drizzle
- Auth: Better Auth (2주 차부터 게이트웨이 JWT 검증)
- 메시지 큐: RabbitMQ / 파일: Cloudflare R2
- Test: Vitest, Playwright

## 규칙

- 한 번에 기능 하나만 구현한다.
- 모듈끼리 서로의 DB 테이블을 직접 건드리지 않는다.
- 모든 API는 입력 검증(zod)과 공통 에러 형식을 따른다.
- 비밀값은 .env에만 두고 코드에 하드코딩하지 않는다.
- 기능을 끝내면 테스트 방법을 알려 준다.
- 각각 모든 파일에 대해서 자세한 설명을 해준다. 예를 들면 이것은 yaml파일이라고 하면 yaml이 뭔지 md가 뭔지 등등 그런 파일에 대한 설명을 해준다.

## 응답 언어

- 모든 답변과 설명은 한국어로 한다. 코드 주석도 한국어로 쓴다. (변수·함수 이름은 영어)

## API 공통 규칙

- 명세: docs/openapi.yaml (OpenAPI 3.1). API를 바꿀 때는 명세부터 고친다.
- URL: 복수형 명사, 계층 구조 (예: GET /restaurants/{id}/reviews)
- JSON 필드 이름: camelCase
- 응답 형식
  - 성공: { "data": ..., "error": null }
  - 실패: { "data": null, "error": { "code": "REVIEW_NOT_FOUND", "message": "..." } }
- 에러 코드: 대문자 스네이크 케이스 (예: EMAIL_ALREADY_EXISTS)
- 상태 코드: 200 조회·수정, 201 생성, 204 삭제(본문 없음), 400 입력 오류, 401 로그인 필요, 403 권한 없음, 404 없음, 409 중복
- 날짜: ISO 8601 (예: 2026-12-08T19:00:00+09:00)
- 인증: 1주 차는 쿠키 세션(Better Auth), 2주 차에 게이트웨이 JWT로 바꾼다.
- 페이지네이션: 피드는 커서 방식(?cursor=...&limit=20), 맛집 검색은 페이지 번호 방식(?page=1&size=20)
