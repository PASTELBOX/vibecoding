import type { Context } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'

// 모든 API 응답은 { data, error } 형식을 따른다. (CLAUDE.md 'API 공통 규칙')

/** 성공 응답: { data: ..., error: null } */
export function ok<T>(c: Context, data: T, status: ContentfulStatusCode = 200) {
  return c.json({ data, error: null }, status)
}

/** 실패 응답: { data: null, error: { code, message } } */
export function fail(c: Context, status: ContentfulStatusCode, code: string, message: string) {
  return c.json({ data: null, error: { code, message } }, status)
}
