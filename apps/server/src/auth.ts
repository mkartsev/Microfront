import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { Express, Response } from 'express'

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60
/** Refresh cookie + серверная сессия при «Запомнить меня». */
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000
/** Без «Запомнить» — сессионная cookie (без maxAge) и более короткий TTL на сервере. */
const SESSION_ONLY_TTL_MS = 24 * 60 * 60 * 1000
const REFRESH_COOKIE = 'refresh_token'
const JWT_ALG = 'HS256'

type JwtPayload = {
  sub: string
  sid: string
  iat: number
  exp: number
}

type ServerSession = {
  sessionId: string
  userId: string
  refreshToken: string
  expiresAt: number
  rememberMe: boolean
}

const DEV_USER = {
  id: '12345',
  email: 'dev.user@domain.local',
  name: 'Константинопольский Константин Константинович',
  short_name: 'Константинопольский К. К.',
  bitrix_id: '12345',
  ldap: 'ldap_dev_7xk29',
  photo: 'https://placebear.com/64/64',
  roles: [
    {
      _id: '6038a8761dad273c2f5a4d28',
      system_name: 'user-service',
      role_name: 'admin',
      role_title: 'Администратор'
    },
    {
      _id: '6038a8761dad273c2f5a4d37',
      system_name: 'remote',
      role_name: 'admin',
      role_title: 'Администратор'
    }
  ],
  publisher: 'eksmo'
}

const TEST_USER = {
  id: '67890',
  email: 'test.user@domain.local',
  name: 'Свидригайлов Александр Святозарович',
  short_name: 'Свидригайлов А. С.',
  bitrix_id: '67890',
  ldap: 'ldap_dev_7xk28',
  photo: 'https://placebear.com/64/64',
  roles: [
    {
      _id: '6038a8761dad273c2f5a4d28',
      system_name: 'ui',
      role_name: 'user',
      role_title: 'Дизайнер'
    }
  ],
  publisher: 'ast'
}

const sessionsByRefreshToken = new Map<string, ServerSession>()
const sessionsById = new Map<string, ServerSession>()

function createToken(size = 32) {
  return randomBytes(size).toString('base64url')
}

function encodeBase64Url(value: string) {
  return Buffer.from(value, 'utf8').toString('base64url')
}

function decodeBase64Url(value: string) {
  return Buffer.from(value, 'base64url').toString('utf8')
}

function signJwt(payload: JwtPayload, secret: string) {
  const header = { alg: JWT_ALG, typ: 'JWT' }
  const encodedHeader = encodeBase64Url(JSON.stringify(header))
  const encodedPayload = encodeBase64Url(JSON.stringify(payload))
  const unsignedToken = `${encodedHeader}.${encodedPayload}`
  const signature = createHmac('sha256', secret)
    .update(unsignedToken)
    .digest('base64url')
  return `${unsignedToken}.${signature}`
}

function verifyJwt(token: string, secret: string): JwtPayload | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null

  const [encodedHeader, encodedPayload, encodedSignature] = parts
  if (!encodedHeader || !encodedPayload || !encodedSignature) return null

  const unsignedToken = `${encodedHeader}.${encodedPayload}`
  const expectedSignature = createHmac('sha256', secret)
    .update(unsignedToken)
    .digest('base64url')

  try {
    const actual = Buffer.from(encodedSignature, 'base64url')
    const expected = Buffer.from(expectedSignature, 'base64url')
    if (actual.length !== expected.length) return null
    if (!timingSafeEqual(actual, expected)) return null
  } catch {
    return null
  }

  try {
    const header = JSON.parse(decodeBase64Url(encodedHeader)) as {
      alg?: string
      typ?: string
    }
    if (header.alg !== JWT_ALG || header.typ !== 'JWT') return null

    const payload = JSON.parse(decodeBase64Url(encodedPayload)) as {
      sub?: string
      sid?: string
      iat?: number
      exp?: number
    }
    if (typeof payload.sub !== 'string') return null
    if (typeof payload.sid !== 'string') return null
    if (typeof payload.iat !== 'number') return null
    if (typeof payload.exp !== 'number') return null
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null
    return {
      sub: payload.sub,
      sid: payload.sid,
      iat: payload.iat,
      exp: payload.exp
    }
  } catch {
    return null
  }
}

function issueAccessToken(userId: string, sessionId: string, secret: string) {
  const iat = Math.floor(Date.now() / 1000)
  const exp = iat + ACCESS_TOKEN_TTL_SECONDS
  const token = signJwt({ sub: userId, sid: sessionId, iat, exp }, secret)
  return {
    token,
    access_token: token,
    token_type: 'Bearer',
    expires_in: ACCESS_TOKEN_TTL_SECONDS
  }
}

function getBearerToken(authorization?: string) {
  if (!authorization) return null
  const [scheme, token] = authorization.split(' ')
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null
  return token
}

function removeSession(session: ServerSession) {
  sessionsByRefreshToken.delete(session.refreshToken)
  sessionsById.delete(session.sessionId)
}

function createSession(userId: string, rememberMe: boolean): ServerSession {
  const ttl = rememberMe ? REFRESH_TOKEN_TTL_MS : SESSION_ONLY_TTL_MS
  const session: ServerSession = {
    sessionId: createToken(24),
    userId,
    refreshToken: createToken(32),
    expiresAt: Date.now() + ttl,
    rememberMe
  }
  sessionsByRefreshToken.set(session.refreshToken, session)
  sessionsById.set(session.sessionId, session)
  return session
}

function getAccessSession(authorization: string | undefined, secret: string) {
  const token = getBearerToken(authorization)
  if (!token) return null

  const payload = verifyJwt(token, secret)
  if (!payload) return null

  const session = sessionsById.get(payload.sid)
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    removeSession(session)
    return null
  }
  if (session.userId !== payload.sub) return null

  return session
}

function getRefreshTokenFromCookie(cookieHeader?: string) {
  if (!cookieHeader) return null
  const row = cookieHeader
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${REFRESH_COOKIE}=`))
  if (!row) return null
  return decodeURIComponent(row.slice(REFRESH_COOKIE.length + 1))
}

function getSessionFromCookie(cookieHeader?: string) {
  const refreshToken = getRefreshTokenFromCookie(cookieHeader)
  if (!refreshToken) return null

  const session = sessionsByRefreshToken.get(refreshToken)
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    removeSession(session)
    return null
  }
  return session
}

function setRefreshCookie(res: Response, refreshToken: string, rememberMe: boolean) {
  const base = {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/'
  }
  if (rememberMe) {
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...base,
      maxAge: REFRESH_TOKEN_TTL_MS
    })
  } else {
    res.cookie(REFRESH_COOKIE, refreshToken, base)
  }
}

export function registerAuthRoutes(app: Express) {
  const devLogin = process.env.AUTH_EMAIL
  const devPassword = process.env.AUTH_PASSWORD
  const jwtSecret = process.env.AUTH_JWT_SECRET ?? devPassword

  if (!devLogin || !devPassword) {
    throw new Error('AUTH_EMAIL and AUTH_PASSWORD are required in server env files')
  }
  if (!jwtSecret) {
    throw new Error('AUTH_JWT_SECRET or AUTH_PASSWORD is required in server env files')
  }

  app.post('/api/auth/login', (req, res) => {
    const body = (req.body ?? {}) as {
      email?: string
      password?: string
      rememberMe?: boolean
    }
    if (!body.email || !body.password) {
      res.status(400).json({ success: false, message: 'email and password are required' })
      return
    }
    if (body.email !== devLogin || body.password !== devPassword) {
      res.status(401).json({ success: false, message: 'invalid credentials' })
      return
    }

    const rememberMe = body.rememberMe !== false
    const session = createSession(DEV_USER.id, rememberMe)
    setRefreshCookie(res, session.refreshToken, session.rememberMe)
    res.json({
      success: true,
      ...issueAccessToken(DEV_USER.id, session.sessionId, jwtSecret)
    })
  })

  app.post('/api/auth/logout', (req, res) => {
    const session = getSessionFromCookie(req.headers.cookie)
    if (session) removeSession(session)

    res.clearCookie(REFRESH_COOKIE, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/'
    })
    res.json({ success: true })
  })

  app.get('/api/auth/refresh', (req, res) => {
    const session = getSessionFromCookie(req.headers.cookie)
    if (!session) {
      res.status(401).json({ success: false, message: 'Unauthorized' })
      return
    }

    const ttl = session.rememberMe ? REFRESH_TOKEN_TTL_MS : SESSION_ONLY_TTL_MS
    session.expiresAt = Date.now() + ttl
    setRefreshCookie(res, session.refreshToken, session.rememberMe)
    res.json({
      success: true,
      ...issueAccessToken(session.userId, session.sessionId, jwtSecret)
    })
  })

  app.get('/api/me', (req, res) => {
    const accessSession = getAccessSession(req.headers.authorization, jwtSecret)
    if (accessSession && accessSession.userId === DEV_USER.id) {
      res.json({ success: true, user: DEV_USER })
      return
    }

    const refreshSession = getSessionFromCookie(req.headers.cookie)
    if (!refreshSession || refreshSession.userId !== DEV_USER.id) {
      res.status(401).json({ success: false, message: 'Unauthorized' })
      return
    }

    res.json({ success: true, user: DEV_USER })
  })
}
