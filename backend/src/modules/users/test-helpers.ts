import { randomUUID } from 'node:crypto'
import { inArray } from 'drizzle-orm'
import { createApp } from '../../app'
import { db } from '../../db/client'
import { user } from './schema'

// 회원 모듈 테스트들이 함께 쓰는 도구. 테스트 파일에서만 불러온다.

export const TEST_PASSWORD = 'matlog1234'

/**
 * 테스트 계정 관리자. 테스트 파일마다 하나씩 만든다.
 * - newEmail(): 겹치지 않는 이메일을 만들고 기록해 둔다
 * - cleanup(): 기록한 이메일의 계정을 모두 지운다 (afterAll에서 호출)
 */
export function createTestAccounts() {
  const emails: string[] = []

  return {
    newEmail() {
      const email = `test-${randomUUID()}@example.com`
      emails.push(email)
      return email
    },
    async cleanup() {
      // user를 지우면 session, account도 함께 지워진다. (외래 키 ON DELETE cascade)
      if (emails.length > 0) {
        await db.delete(user).where(inArray(user.email, emails))
      }
    },
  }
}

/** JSON 본문으로 요청을 보낸다. cookie를 주면 로그인한 상태로 보낸다. */
export function sendJson(method: string, path: string, body?: unknown, cookie?: string) {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (cookie) headers.Cookie = cookie

  return createApp().request(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

/** 회원가입 요청 */
export function signUp(body: unknown) {
  return sendJson('POST', '/users', body)
}

/**
 * 응답의 Set-Cookie에서 "이름=값" 부분만 꺼내, 다음 요청의 Cookie 헤더로 쓸 수 있게 만든다.
 * 예: "better-auth.session_token=abc; Path=/; HttpOnly" → "better-auth.session_token=abc"
 */
export function cookieFrom(res: Response) {
  return res.headers
    .getSetCookie()
    .map((cookie) => cookie.split(';')[0])
    .join('; ')
}
