import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { env } from '../../config/env'
import { db } from '../../db/client'
// 테이블 설계 파일. Better Auth CLI로 생성했다. 설정(role 등)을 바꾸면 다시 생성한다:
// npx.cmd auth@latest generate --config src/modules/users/auth.ts --output src/modules/users/schema.ts
import * as schema from './schema'

// Better Auth 설정. 회원가입·로그인·세션 관리를 맡는다.
// 주의: Better Auth 자체 주소(/api/auth/*)는 열지 않는다. 우리 API(/users, /sessions)가 서버 안에서 auth.api를 호출한다.
// 자체 주소를 열면 우리 입력 검사를 건너뛰고 role: ADMIN으로 가입할 수 있기 때문이다.
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8, // 명세 CreateUserRequest와 같게
    maxPasswordLength: 128,
    autoSignIn: true, // 가입하면 바로 로그인 (명세: 가입 성공 시 세션 쿠키 발급)
  },
  user: {
    additionalFields: {
      // 회원 역할. ADMIN은 회원가입으로 만들 수 없고 DB에서 직접 지정한다. (CLAUDE.md '역할')
      role: {
        type: ['CUSTOMER', 'OWNER', 'ADMIN'],
        required: true,
      },
    },
  },
})
