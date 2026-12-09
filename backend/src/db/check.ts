import { sql } from 'drizzle-orm'
import { db, pool } from './client'

// DB 연결 확인용 스크립트. 실행: npm run db:check
// 서버를 켜지 않고 DB에 질문 하나만 보내 보고 끝난다.
try {
  // drizzle은 시각 값을 Date가 아니라 글자(string)로 돌려준다.
  const result = await db.execute<{ now: string; version: string }>(
    sql`SELECT now() AS now, version() AS version`,
  )
  const row = result.rows[0]
  const version = row.version.split(' ').slice(0, 2).join(' ')

  console.log('DB 연결 성공')
  console.log(`DB 서버 시각: ${row.now}`)
  console.log(`PostgreSQL 버전: ${version}`)
} catch (err) {
  console.error('DB 연결 실패:', err instanceof Error ? err.message : err)
  process.exitCode = 1
} finally {
  // 풀을 닫아야 프로그램이 끝난다. (열린 연결이 있으면 Node가 계속 기다린다)
  await pool.end()
}
