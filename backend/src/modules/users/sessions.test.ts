import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../db/client'
import { cookieFrom, createTestAccounts, sendJson, signUp, TEST_PASSWORD } from './test-helpers'

// 실제 Neon DB에 테스트 계정을 만들고, 끝나면 지운다.
const accounts = createTestAccounts()
let email: string

// 로그인할 계정을 먼저 하나 가입시켜 둔다.
beforeAll(async () => {
  email = accounts.newEmail()
  const res = await signUp({ email, password: TEST_PASSWORD, nickname: '로그인테스트', role: 'CUSTOMER' })
  expect(res.status).toBe(201)
})

afterAll(async () => {
  await accounts.cleanup()
  await pool.end()
})

/** 로그인 요청 */
function signIn(body: unknown) {
  return sendJson('POST', '/sessions', body)
}

describe('POST /sessions (로그인)', () => {
  it('맞는 이메일과 비밀번호면 201, 세션 쿠키, 내 정보를 돌려준다', async () => {
    const res = await signIn({ email, password: TEST_PASSWORD })
    const body = await res.json()

    expect(res.status).toBe(201)
    expect(cookieFrom(res)).toContain('session_token=')
    expect(body.error).toBeNull()
    expect(body.data).toMatchObject({ email, nickname: '로그인테스트', role: 'CUSTOMER' })
    expect(body.data).not.toHaveProperty('password')
  })

  it('비밀번호가 틀리면 401 INVALID_CREDENTIALS', async () => {
    const res = await signIn({ email, password: 'wrong-password' })
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error.code).toBe('INVALID_CREDENTIALS')
    expect(res.headers.getSetCookie()).toHaveLength(0) // 쿠키를 주면 안 된다
  })

  it('없는 이메일도 비밀번호 틀림과 똑같은 응답을 준다 (계정 열거 방지)', async () => {
    const wrongPassword = await signIn({ email, password: 'wrong-password' })
    const unknownEmail = await signIn({ email: accounts.newEmail(), password: TEST_PASSWORD })

    expect(unknownEmail.status).toBe(wrongPassword.status)
    expect(await unknownEmail.json()).toEqual(await wrongPassword.json())
  })

  it('128자를 넘는 비밀번호도 500이 아니라 401', async () => {
    const res = await signIn({ email, password: 'a'.repeat(129) })
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body.error.code).toBe('INVALID_CREDENTIALS')
  })

  it('이메일 형식이 아니거나 비밀번호가 비어 있으면 400', async () => {
    const res = await signIn({ email: 'not-an-email', password: '' })
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })
})

describe('DELETE /sessions/current (로그아웃)', () => {
  /** 로그인해서 새 세션 쿠키를 받는다 */
  async function loginCookie() {
    const res = await signIn({ email, password: TEST_PASSWORD })
    expect(res.status).toBe(201)
    return cookieFrom(res)
  }

  it('로그아웃하면 204, 본문 없음, 쿠키를 지우는 헤더가 온다', async () => {
    const cookie = await loginCookie()
    const res = await sendJson('DELETE', '/sessions/current', undefined, cookie)

    expect(res.status).toBe(204)
    expect(await res.text()).toBe('')
    // 쿠키 삭제 = 같은 이름의 쿠키를 Max-Age=0(지금 바로 만료)으로 다시 보내는 것
    const sessionCookie = res.headers.getSetCookie().find((c) => c.includes('session_token='))
    expect(sessionCookie).toContain('Max-Age=0')
  })

  it('로그아웃한 쿠키로는 더 이상 내 정보를 볼 수 없다 (DB에서 세션이 지워졌다)', async () => {
    const cookie = await loginCookie()
    expect((await sendJson('GET', '/users/me', undefined, cookie)).status).toBe(200)

    await sendJson('DELETE', '/sessions/current', undefined, cookie)

    // 브라우저라면 쿠키가 지워졌겠지만, 누군가 쿠키 값을 미리 복사해 뒀다고 가정하고 그대로 다시 보낸다
    expect((await sendJson('GET', '/users/me', undefined, cookie)).status).toBe(401)
  })

  it('다른 곳의 로그인은 유지된다 (지금 세션 하나만 지운다)', async () => {
    const phone = await loginCookie()
    const laptop = await loginCookie()

    await sendJson('DELETE', '/sessions/current', undefined, phone)

    expect((await sendJson('GET', '/users/me', undefined, laptop)).status).toBe(200)
  })

  it('로그인하지 않고 로그아웃하면 401 UNAUTHORIZED', async () => {
    const res = await sendJson('DELETE', '/sessions/current')

    expect(res.status).toBe(401)
    expect((await res.json()).error.code).toBe('UNAUTHORIZED')
  })
})
