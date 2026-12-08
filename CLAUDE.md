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
