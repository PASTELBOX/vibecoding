import { isAPIError } from 'better-auth/api'
import { Hono } from 'hono'
import { z } from 'zod'
import { AppError } from '../../lib/app-error'
import { ok } from '../../lib/response'
import { validateJson } from '../../lib/validate'
import { auth } from './auth'

// 회원가입 요청 규칙 (명세: components/schemas/CreateUserRequest)
const createUserSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128),
  nickname: z.string().min(2).max(20),
  // ADMIN은 회원가입으로 만들 수 없다. 여기서 막지 않으면 누구나 관리자가 될 수 있다.
  role: z.enum(['CUSTOMER', 'OWNER']),
})

export const usersRoutes = new Hono()

// POST /users: 회원가입. 성공하면 바로 로그인되어 세션 쿠키가 발급된다.
usersRoutes.post('/', validateJson(createUserSchema), async (c) => {
  const { email, password, nickname, role } = c.req.valid('json')

  try {
    const { headers, response } = await auth.api.signUpEmail({
      // Better Auth에서는 닉네임을 name 칸에 저장한다. (ERD: user.name = API의 nickname)
      body: { email, password, name: nickname, role },
      // 접속 환경(IP, 브라우저 정보)을 세션에 남기도록 원래 요청 헤더를 넘긴다.
      headers: c.req.raw.headers,
      // 세션 쿠키(Set-Cookie)를 받기 위해 헤더도 함께 돌려받는다.
      returnHeaders: true,
    })

    // Better Auth가 만든 세션 쿠키를 우리 응답에 그대로 붙인다.
    for (const cookie of headers.getSetCookie()) {
      c.header('Set-Cookie', cookie, { append: true })
    }

    const { user } = response
    return ok(
      c,
      {
        id: user.id,
        email: user.email,
        nickname: user.name,
        role: user.role,
        createdAt: user.createdAt.toISOString(),
      },
      201,
    )
  } catch (err) {
    // 이미 가입된 이메일: Better Auth는 422를 쓰지만, 우리 규칙(중복 = 409)으로 바꾼다.
    if (isAPIError(err) && err.body?.code === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', '이미 가입된 이메일입니다.')
    }
    // 그 밖의 오류는 app.ts의 에러 처리기가 500으로 응답한다.
    throw err
  }
})
