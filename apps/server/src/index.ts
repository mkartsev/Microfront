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

app.use(
  cors({
    origin: (
      process.env.CORS_ORIGINS?.split(',').map((s) => s.trim()) ?? [
        'http://localhost:3000'
      ]
    ),
    credentials: true
  })
)

app.use(express.json())

registerAuthRoutes(app)

app.get('/health', (_req, res) => {
  res.json({ success: true, health: 'ok' })
})

app.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`)
})
