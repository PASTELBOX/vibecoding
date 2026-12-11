import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../db/client'
import { cookieFrom, createTestAccounts, sendJson, signUp, TEST_PASSWORD } from './test-helpers'

const accounts = createTestAccounts()
let email: string
let signUpCookie: string

// 가입하면 바로 로그인된다(autoSignIn). 이때 받은 쿠키를 아래 테스트에서 쓴다.
beforeAll(async () => {
  email = accounts.newEmail()
  const res = await signUp({ email, password: TEST_PASSWORD, nickname: '내정보테스트', role: 'OWNER' })
  expect(res.status).toBe(201)
  signUpCookie = cookieFrom(res)
})

afterAll(async () => {
  await accounts.cleanup()
  await pool.end()
})

/** 내 정보 요청. cookie를 주면 로그인한 상태로 보낸다. */
function getMe(cookie?: string) {
  return sendJson('GET', '/users/me', undefined, cookie)
}

describe('GET /users/me (내 정보)', () => {
  it('쿠키 없이 요청하면 401 UNAUTHORIZED', async () => {
    const res = await getMe()
    const body = await res.json()

    expect(res.status).toBe(401)
    expect(body).toEqual({
      data: null,
      error: { code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' },
    })
  })

  it('가입 때 받은 쿠키로 요청하면 200 + 내 정보', async () => {
    const res = await getMe(signUpCookie)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.error).toBeNull()
    expect(body.data).toMatchObject({ email, nickname: '내정보테스트', role: 'OWNER' })
    expect(Object.keys(body.data).sort()).toEqual(['createdAt', 'email', 'id', 'nickname', 'role'])
  })

  it('로그인해서 받은 쿠키로도 200', async () => {
    const login = await sendJson('POST', '/sessions', { email, password: TEST_PASSWORD })
    const res = await getMe(cookieFrom(login))

    expect(res.status).toBe(200)
    expect((await res.json()).data.email).toBe(email)
  })

  it('엉터리 쿠키로 요청하면 401', async () => {
    const res = await getMe('better-auth.session_token=fake-token.fake-signature')

    expect(res.status).toBe(401)
    expect((await res.json()).error.code).toBe('UNAUTHORIZED')
  })
})
