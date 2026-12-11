import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { AppError } from './lib/app-error'
import { fail, ok } from './lib/response'
import { usersRoutes } from './modules/users/routes'
import { sessionsRoutes } from './modules/users/sessions-routes'

// 앱을 조립하는 곳. 서버를 켜는 index.ts와 나눠 두면, 테스트에서 서버를 켜지 않고도 이 앱에 요청을 보낼 수 있다.
// 함수로 만들어 두면 테스트마다 새 앱을 만들 수 있다. (Hono는 요청을 한 번 처리한 앱에는 경로를 더 추가할 수 없다)
export function createApp() {
  const app = new Hono()

  // 서버 상태 확인 (명세: GET /health)
  app.get('/health', (c) => ok(c, { status: 'ok' }))

  // 모듈별 API 연결
  app.route('/users', usersRoutes)
  app.route('/sessions', sessionsRoutes)

  // 등록되지 않은 주소로 요청이 오면 404
  app.notFound((c) => fail(c, 404, 'NOT_FOUND', '요청한 주소를 찾을 수 없습니다.'))

  // 처리 중 에러가 나면 여기로 모인다
  app.onError((err, c) => {
    // 예상한 실패: 정해 둔 상태 코드와 에러 코드로 응답
    if (err instanceof AppError) {
      return fail(c, err.status, err.code, err.message)
    }
    // Hono가 직접 던진 HTTP 에러 (예: 깨진 JSON → 400)
    if (err instanceof HTTPException) {
      const code = err.status === 400 ? 'VALIDATION_ERROR' : 'HTTP_ERROR'
      const message = err.status === 400 ? '입력값을 확인해 주세요: (본문)' : err.message
      return fail(c, err.status, code, message)
    }
    // 예상하지 못한 오류: 원인은 서버 로그에만 남기고, 응답에는 일반 문구만 보낸다 (내부 정보 노출 방지)
    console.error(err)
    return fail(c, 500, 'INTERNAL_SERVER_ERROR', '서버에 문제가 발생했습니다.')
  })

  return app
}
