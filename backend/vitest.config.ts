import { defineConfig } from 'vitest/config'

// 테스트할 때도 .env를 읽는다. 앱이 DB 연결 코드를 불러오므로 DATABASE_URL 등이 필요하다.
// (npm run dev는 --env-file=.env로 읽지만, vitest는 직접 읽어 줘야 한다)
process.loadEnvFile('.env')

export default defineConfig({
  test: {
    // 회원가입 테스트는 인터넷 너머의 Neon DB와 통신하므로 기본 5초보다 넉넉하게 기다린다.
    testTimeout: 15_000,
  },
})
