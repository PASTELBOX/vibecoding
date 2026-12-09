import { zValidator } from '@hono/zod-validator'
import type { ZodType } from 'zod'
import { fail } from './response'

/**
 * 요청 본문(JSON)을 zod 스키마로 검사하는 미들웨어.
 * 규칙에 맞지 않으면 핸들러를 실행하지 않고 400 VALIDATION_ERROR로 응답한다.
 *
 * 사용 예: app.post('/users', validateJson(createUserSchema), (c) => { const body = c.req.valid('json') })
 */
export function validateJson<T extends ZodType>(schema: T) {
  return zValidator('json', schema, (result, c) => {
    if (!result.success) {
      // 어떤 칸이 틀렸는지만 알려 준다. 입력값 자체는 응답에 넣지 않는다. (비밀번호가 들어 있을 수 있음)
      const fields = [...new Set(result.error.issues.map((issue) => issue.path.join('.') || '(본문)'))]
      return fail(c, 400, 'VALIDATION_ERROR', `입력값을 확인해 주세요: ${fields.join(', ')}`)
    }
  })
}
