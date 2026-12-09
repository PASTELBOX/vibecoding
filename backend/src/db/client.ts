import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { env } from '../config/env'

// 커넥션 풀: DB 연결을 미리 몇 개 만들어 두고 요청마다 빌려 쓰고 돌려준다.
// 요청마다 새로 연결하면 느리기 때문이다.
export const pool = new Pool({ connectionString: env.DATABASE_URL })

// drizzle: SQL을 TypeScript 코드로 쓰게 해 주는 도구(ORM). 위의 풀을 통해 DB와 통신한다.
export const db = drizzle({ client: pool })
