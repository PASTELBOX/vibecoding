import { describe, expect, it, vi } from 'vitest'
import { createApp } from './app'
import { AppError } from './lib/app-error'

// app.request()는 서버를 켜지 않고 앱에 직접 요청을 보낸다.
// 테스트마다 createApp()으로 새 앱을 만들어 서로 영향을 주지 않게 한다.
describe('기본 구조', () => {
  it('GET /health는 200과 { data, error } 형식으로 응답한다', async () => {
    const app = createApp()

    const res = await app.request('/health')

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ data: { status: 'ok' }, error: null })
  })

  it('없는 주소는 404 NOT_FOUND로 응답한다', async () => {
    const app = createApp()

    const res = await app.request('/no-such-path')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({
      data: null,
      error: { code: 'NOT_FOUND', message: '요청한 주소를 찾을 수 없습니다.' },
    })
  })

  it('AppError는 정해 둔 상태 코드와 에러 코드로 응답한다', async () => {
    const app = createApp()
    // 테스트용 경로를 추가한다
    app.get('/__test/app-error', () => {
      throw new AppError(409, 'TIME_SLOT_FULL', '남은 자리가 부족합니다.')
    })

    const res = await app.request('/__test/app-error')

    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({
      data: null,
      error: { code: 'TIME_SLOT_FULL', message: '남은 자리가 부족합니다.' },
    })
  })

  it('예상하지 못한 오류는 500으로 응답하고 원인을 숨긴다', async () => {
    const app = createApp()
    app.get('/__test/crash', () => {
      throw new Error('DB 비밀번호가 틀림')
    })
    // 테스트 출력이 지저분해지지 않도록 console.error를 잠시 막는다
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const res = await app.request('/__test/crash')
    const body = await res.json()

    expect(res.status).toBe(500)
    expect(body.error.code).toBe('INTERNAL_SERVER_ERROR')
    expect(JSON.stringify(body)).not.toContain('DB 비밀번호')
    spy.mockRestore()
  })
})
