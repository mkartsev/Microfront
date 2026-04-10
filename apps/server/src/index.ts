import { config } from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import cors from 'cors'
import express from 'express'
import { registerAuthRoutes } from './auth.js'
import { registerArticlesRoutes } from './articles.js'

const here = fileURLToPath(new URL('.', import.meta.url))
const mode = process.env.MODE ?? process.env.NODE_ENV ?? 'dev'
const envFiles = [`.env.${mode}`, '.env.local', '.env']

for (const envFile of envFiles) {
  config({ path: path.resolve(here, `../${envFile}`), quiet: true })
}

const port = Number(process.env.PORT) || 4000
const app = express()

/** Любой порт localhost / 127.0.0.1 — не нужно перечислять в env. */
function isLocalhostOrigin(origin: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true)
        return
      }
      if (isLocalhostOrigin(origin)) {
        callback(null, true)
        return
      }
      callback(new Error('Not allowed by CORS'))
    },
    credentials: true
  })
)

app.use(express.json())

registerAuthRoutes(app)
registerArticlesRoutes(app)

app.get('/health', (_req, res) => {
  res.json({ success: true, health: 'ok' })
})

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`)
})
