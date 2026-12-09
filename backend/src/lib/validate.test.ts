import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { createApp } from '../app'
import { ok } from './response'
import { validateJson } from './validate'

// 테스트용 규칙: 이름은 2글자 이상, 나이는 정수
const testSchema = z.object({
  name: z.string().min(2),
  age: z.number().int(),
})

// 테스트마다 새 앱에 검사용 경로를 하나 붙인다
function createTestApp() {
  const app = createApp()
  app.post('/__test/validate', validateJson(testSchema), (c) => ok(c, c.req.valid('json')))
  return app
}

function postJson(app: ReturnType<typeof createTestApp>, body: string) {
  return app.request('/__test/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
  })
}

describe('validateJson', () => {
  it('규칙에 맞으면 핸들러가 실행된다', async () => {
    const res = await postJson(createTestApp(), JSON.stringify({ name: '민지', age: 25 }))

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ data: { name: '민지', age: 25 }, error: null })
  })

  it('규칙에 어긋나면 400 VALIDATION_ERROR와 틀린 칸 이름을 돌려준다', async () => {
    const res = await postJson(createTestApp(), JSON.stringify({ name: '민', age: 'abc' }))
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.data).toBeNull()
    expect(body.error.code).toBe('VALIDATION_ERROR')
    expect(body.error.message).toContain('name')
    expect(body.error.message).toContain('age')
  })

  it('JSON 문법이 깨져 있어도 400 VALIDATION_ERROR로 응답한다', async () => {
    const res = await postJson(createTestApp(), '{ "name": "민지"')
    const body = await res.json()

    expect(res.status).toBe(400)
    expect(body.error.code).toBe('VALIDATION_ERROR')
  })
})
