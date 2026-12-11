import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { pool } from '../../db/client'
import { cookieFrom, createTestAccounts, sendJson, signUp, TEST_PASSWORD } from './test-helpers'

const accounts = createTestAccounts()
let email: string
let userId: string
let cookie: string

// 프로필을 조회할 계정을 하나 가입시켜 두고, 그 ID와 쿠키를 기억한다.
beforeAll(async () => {
  email = accounts.newEmail()
  const res = await signUp({ email, password: TEST_PASSWORD, nickname: '프로필테스트', role: 'CUSTOMER' })
  expect(res.status).toBe(201)
  userId = (await res.json()).data.id
  cookie = cookieFrom(res)
})

afterAll(async () => {
  await accounts.cleanup()
  await pool.end()
})

describe('GET /users/{userId} (공개 프로필)', () => {
  it('로그인하지 않아도 200 + 공개 정보만 (이메일·역할 없음)', async () => {
    const res = await sendJson('GET', `/users/${userId}`) // 쿠키 없음
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.error).toBeNull()
    expect(body.data).toEqual({
      id: userId,
      nickname: '프로필테스트',
      createdAt: expect.any(String),
    })
    // 필드가 정확히 이 세 개뿐이어야 한다. email, role이 섞여 나가면 개인정보 노출이다.
    expect(Object.keys(body.data).sort()).toEqual(['createdAt', 'id', 'nickname'])
    // 날짜는 ISO 8601 형식
    expect(new Date(body.data.createdAt).toISOString()).toBe(body.data.createdAt)
  })

  it('없는 ID면 404 USER_NOT_FOUND', async () => {
    const res = await sendJson('GET', '/users/no-such-user-id')

    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({
      data: null,
      error: { code: 'USER_NOT_FOUND', message: '회원을 찾을 수 없습니다.' },
    })
  })

  it('/users/me는 여전히 내 정보 API로 간다 (경로 순서 확인)', async () => {
    // "me"를 회원 ID로 착각했다면, 쿠키가 있어도 404 USER_NOT_FOUND가 나왔을 것이다
    const withCookie = await sendJson('GET', '/users/me', undefined, cookie)
    expect(withCookie.status).toBe(200)
    expect((await withCookie.json()).data.email).toBe(email)

    // 쿠키가 없으면 공개 프로필 404가 아니라 로그인 필요 401이어야 한다
    const withoutCookie = await sendJson('GET', '/users/me')
    expect(withoutCookie.status).toBe(401)
  })
})
