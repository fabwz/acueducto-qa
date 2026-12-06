import { createApp, createContainer, TOKENS } from '@boot'
import { env } from '@env'
import { openDatabase } from '@data/db-connection'

const db = openDatabase(env.DATABASE_PATH)
const services = createContainer(db)

// First run only: without a user nobody could create the others.
if (env.ADMIN_USERNAME && env.ADMIN_PASSWORD && services.resolve(TOKENS.users).count() === 0) {
  await services
    .resolve(TOKENS.userAccounts)
    .create({ username: env.ADMIN_USERNAME, password: env.ADMIN_PASSWORD, role: 'administrator' }, null)
}

createApp(db).listen({ hostname: env.HOST, port: env.PORT })
console.log(`Listening on http://${env.HOST}:${env.PORT}`)
