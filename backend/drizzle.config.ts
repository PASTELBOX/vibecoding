import { defineConfig } from 'drizzle-kit'

// drizzle-kit(테이블을 만들고 바꾸는 도구)의 설정. 3단계에서 회원 테이블을 만들 때부터 쓴다.
// drizzle-kit은 .env를 자동으로 읽지 않으므로 직접 읽는다.
process.loadEnvFile('.env')

export default defineConfig({
  dialect: 'postgresql',
  // 테이블 설계 파일은 모듈마다 둔다. 예: src/modules/users/schema.ts
  schema: './src/modules/*/schema.ts',
  // 테이블 변경 기록(마이그레이션 SQL 파일)을 저장할 폴더
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
