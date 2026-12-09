import { serve } from '@hono/node-server'
import { createApp } from './app'

const app = createApp()

// 서버를 실제로 켜는 곳. 포트는 환경 변수 PORT가 있으면 그 값을, 없으면 3000을 쓴다.
const port = Number(process.env.PORT ?? 3000)

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`맛로그 서버 실행 중: http://localhost:${info.port}`)
})
