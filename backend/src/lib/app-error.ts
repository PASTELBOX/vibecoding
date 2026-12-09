import type { ContentfulStatusCode } from 'hono/utils/http-status'

/**
 * 예상할 수 있는 실패를 나타내는 에러.
 * 예: throw new AppError(404, 'REVIEW_NOT_FOUND', '리뷰를 찾을 수 없습니다.')
 * app.ts의 에러 처리기가 이 값을 그대로 공통 에러 형식으로 바꿔 응답한다.
 */
export class AppError extends Error {
  constructor(
    public readonly status: ContentfulStatusCode,
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = 'AppError'
  }
}
