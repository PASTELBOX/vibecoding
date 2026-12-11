import { isAPIError } from 'better-auth/api'
import { createMiddleware } from 'hono/factory'
import { AppError } from '../../lib/app-error'
import { auth } from './auth'
import type { AuthUser } from './me'

// 미들웨어가 핸들러에 넘겨주는 값의 타입. c.get('user')를 쓰면 이 타입으로 자동 완성된다.
export type AuthVariables = {
  user: AuthUser
}

const unauthorized = () => new AppError(401, 'UNAUTHORIZED', '로그인이 필요합니다.')

/**
 * 로그인 확인 미들웨어. "로그인해야 쓸 수 있는 API" 앞에 붙인다.
 * - 쿠키로 세션을 찾지 못하면 401 UNAUTHORIZED로 끝낸다 (핸들러까지 가지 않는다)
 * - 찾으면 c.set('user', ...)로 회원 정보를 넘기고 다음 단계(핸들러)로 보낸다
 * 다른 모듈(맛집, 예약, 리뷰)도 회원 테이블을 직접 읽지 않고 이 미들웨어를 쓴다.
 */
export const requireAuth = createMiddleware<{ Variables: AuthVariables }>(async (c, next) => {
  let result
  try {
    result = await auth.api.getSession({
      headers: c.req.raw.headers,
      // 세션 만료가 가까우면 Better Auth가 기간을 늘리고 새 쿠키를 준다. 그 쿠키를 받기 위해 헤더도 돌려받는다.
      returnHeaders: true,
    })
  } catch (err) {
    // 세션 연장 도중 세션이 사라진 경우 등: Better Auth가 401을 던진다
    if (isAPIError(err) && err.statusCode === 401) throw unauthorized()
    throw err
  }

  // 연장된 세션 쿠키(또는 만료된 쿠키를 지우는 헤더)를 우리 응답에 붙인다
  for (const cookie of result.headers.getSetCookie()) {
    c.header('Set-Cookie', cookie, { append: true })
  }

  const session = result.response
  if (!session) throw unauthorized()

  c.set('user', session.user)
  await next()
})
