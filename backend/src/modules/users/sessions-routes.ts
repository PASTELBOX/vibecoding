import { isAPIError } from 'better-auth/api'
import { Hono } from 'hono'
import { z } from 'zod'
import { AppError } from '../../lib/app-error'
import { ok } from '../../lib/response'
import { validateJson } from '../../lib/validate'
import { auth } from './auth'
import { toMe } from './me'
import { requireAuth } from './require-auth'

// 로그인 요청 규칙 (명세: components/schemas/CreateSessionRequest)
// 비밀번호 길이 규칙은 가입 때만 검사한다. 로그인에서는 "맞는지"만 보면 된다.
const createSessionSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

// Better Auth가 "로그인 정보가 틀렸다"는 뜻으로 던지는 에러 코드들
// - INVALID_EMAIL_OR_PASSWORD: 없는 이메일이거나 비밀번호가 틀림 (둘을 구분하지 않는다)
// - PASSWORD_TOO_LONG: 128자 초과. 가입 때 128자까지만 받으므로 맞는 비밀번호일 수 없다.
const INVALID_LOGIN_CODES = ['INVALID_EMAIL_OR_PASSWORD', 'PASSWORD_TOO_LONG']

export const sessionsRoutes = new Hono()

// POST /sessions: 로그인. 성공하면 세션 쿠키가 발급된다.
sessionsRoutes.post('/', validateJson(createSessionSchema), async (c) => {
  const { email, password } = c.req.valid('json')

  try {
    const { headers, response } = await auth.api.signInEmail({
      body: { email, password },
      headers: c.req.raw.headers,
      returnHeaders: true,
    })

    // Better Auth가 만든 세션 쿠키를 우리 응답에 그대로 붙인다. (회원가입과 같은 방식)
    for (const cookie of headers.getSetCookie()) {
      c.header('Set-Cookie', cookie, { append: true })
    }

    return ok(c, toMe(response.user), 201)
  } catch (err) {
    // 이메일이 없든 비밀번호가 틀리든 같은 응답을 보낸다.
    // 다르게 보내면 "이 이메일은 가입되어 있다"는 정보를 흘리게 된다. (계정 열거 방지)
    if (isAPIError(err) && INVALID_LOGIN_CODES.includes(String(err.body?.code))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않습니다.')
    }
    throw err
  }
})

// DELETE /sessions/current: 로그아웃. 지금 쓰는 세션 하나만 지운다. (다른 기기의 로그인은 유지)
// 로그인하지 않은 상태라면 requireAuth가 401로 막는다.
sessionsRoutes.delete('/current', requireAuth, async (c) => {
  const { headers } = await auth.api.signOut({
    // 쿠키에 든 세션 토큰으로 DB의 세션을 찾아 지운다.
    headers: c.req.raw.headers,
    // 브라우저 쿠키를 지우는 Set-Cookie(만료 시각을 과거로)를 받기 위해 헤더도 돌려받는다.
    returnHeaders: true,
  })

  for (const cookie of headers.getSetCookie()) {
    c.header('Set-Cookie', cookie, { append: true })
  }

  // 204: 성공했지만 돌려줄 본문이 없다
  return c.body(null, 204)
})
