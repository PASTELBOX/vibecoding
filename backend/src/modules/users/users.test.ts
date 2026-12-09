import { randomUUID } from 'node:crypto'
import { eq, inArray } from 'drizzle-orm'
import { afterAll, describe, expect, it } from 'vitest'
import { createApp } from '../../app'
import { db, pool } from '../../db/client'
import { account, user } from './schema'

// 이 테스트는 개발용 Neon DB에 실제로 가입시킨다. 만든 계정은 끝나면 모두 지운다.
const createdEmails: string[] = []

/** 테스트마다 겹치지 않는 이메일을 만들고, 정리 목록에 기록한다. */
function newEmail() {
  const email = `test-${randomUUID()}@example.com`
  createdEmails.push(email)
  return email
}

function signUp(body: unknown) {
  return createApp().request('/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const validBody = () => ({
  email: newEmail(),
  password: 'matlog1234',
  nickname: '민지',
  role: 'CUSTOMER',
})

afterAll(async () => {
  // user를 지우면 session, account도 함께 지워진다. (외래 키 ON DELETE cascade)
  if (createdEmails.length > 0) {
    await db.delete(user).where(inArray(user.email, createdEmails))
  }
  await pool.end()
})

describe('POST /users (회원가입)', () => {
  it('성공하면 201, 회원 정보, 세션 쿠키를 돌려준다', async () => {
    const body = validBody()

    const res = await signUp(body)
    const json = await res.json()

    expect(res.status).toBe(201)
    expect(json.error).toBeNull()
    expect(json.data).toMatchObject({ email: body.email, nickname: '민지', role: 'CUSTOMER' })
    expect(typeof json.data.id).toBe('string')
    expect(json.data.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    // 응답에 비밀번호가 섞여 나가면 안 된다
    expect(JSON.stringify(json)).not.toContain('matlog1234')
    // 가입하면 바로 로그인: 세션 쿠키가 발급된다
    expect(res.headers.get('set-cookie')).toContain('session_token')
  })

  it('비밀번호는 원문이 아니라 해시로 저장된다', async () => {
    const body = validBody()
    const res = await signUp(body)
    const { data } = await res.json()

    const [row] = await db.select().from(account).where(eq(account.userId, data.id))

    expect(row.password).toBeTruthy()
    expect(row.password).not.toBe('matlog1234')
  })

  it('비밀번호가 8자보다 짧으면 400 VALIDATION_ERROR', async () => {
    const res = await signUp({ ...validBody(), password: '1234' })
    const json = await res.json()

    expect(res.status).toBe(400)
    expect(json.error.code).toBe('VALIDATION_ERROR')
    expect(json.error.message).toContain('password')
  })

  it('이메일 형식이 아니면 400 VALIDATION_ERROR', async () => {
    const res = await signUp({ ...validBody(), email: 'not-an-email' })

    expect(res.status).toBe(400)
    expect((await res.json()).error.code).toBe('VALIDATION_ERROR')
  })

  it('ADMIN으로는 가입할 수 없다 (400)', async () => {
    const res = await signUp({ ...validBody(), role: 'ADMIN' })
    const json = await res.json()

    expect(res.status).toBe(400)
    expect(json.error.message).toContain('role')
  })

  it('이미 가입된 이메일이면 409 EMAIL_ALREADY_EXISTS', async () => {
    const body = validBody()
    await signUp(body)

    const res = await signUp({ ...body, nickname: '다른사람' })
    const json = await res.json()

    expect(res.status).toBe(409)
    expect(json).toEqual({
      data: null,
      error: { code: 'EMAIL_ALREADY_EXISTS', message: '이미 가입된 이메일입니다.' },
    })
  })
})
