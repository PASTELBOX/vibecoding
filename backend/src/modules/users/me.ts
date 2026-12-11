import type { auth } from './auth'

/** Better Auth가 돌려주는 회원 정보의 타입 (role 포함) */
export type AuthUser = typeof auth.$Infer.Session.user

/**
 * 명세의 Me(본인에게만 보여 주는 내 정보) 모양으로 바꾼다.
 * 회원가입, 로그인, 내 정보 조회가 모두 이 모양을 돌려준다.
 */
export function toMe(user: AuthUser) {
  return {
    id: user.id,
    email: user.email,
    nickname: user.name, // Better Auth의 name = API의 nickname
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  }
}
