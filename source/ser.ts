import { createApp } from '@boot'
import { env } from '@env'
import { openDatabase } from '@data/db-connection'

const app = createApp(openDatabase(env.DATABASE_PATH))

app.listen({ hostname: env.HOST, port: env.PORT })
console.log(`Listening on http://${env.HOST}:${env.PORT}`)
