import { z } from 'zod'

// 서버에 필요한 환경 변수의 규칙. 값은 .env 파일에서 읽는다. (package.json의 --env-file=.env)
const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .refine((value) => value.startsWith('postgres://') || value.startsWith('postgresql://')),
  // 세션 쿠키 서명용 비밀값. 짧으면 추측당하기 쉬우므로 32자 이상만 허용한다.
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
})

const result = envSchema.safeParse(process.env)

if (!result.success) {
  // 어떤 변수가 문제인지만 알리고, 값은 출력하지 않는다. (접속 주소에 비밀번호가 들어 있기 때문)
  const names = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))]
  console.error(`환경 변수가 없거나 형식이 잘못됐습니다: ${names.join(', ')}`)
  console.error('backend/.env 파일을 확인하세요. 견본은 backend/.env.example 에 있습니다.')
  process.exit(1)
}

/** 검사를 통과한 환경 변수. 다른 파일은 process.env 대신 이것을 쓴다. */
export const env = result.data
