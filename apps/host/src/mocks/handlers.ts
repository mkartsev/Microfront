import { HttpResponse, http, type RequestHandler } from 'mock-api/msw'

type LoginBody = {
  email?: string
  password?: string
}

const MOCK_ACCESS_TOKEN = 'mock-access-token'
const MOCK_REFRESH_TOKEN = 'mock-refresh-token'
const MOCK_USER_DATA = {
  name: 'Карцев Михаил Викторович',
  short_name: 'Карцев М. В.',
  bitrix_id: '31490',
  ldap: '1eaa1e176e8640fc995e89c2d3f7d3a7',
  photo: 'https://sun1-13.userapi.com/s/v1/ig2/zlQmVHdGJ2ut156tTpkZ7xw_-aLqO5lDZt3ZnfjCC2xfsfgNMoFVaZyLIOjgcRLn5cYIBUC278P75lw3MI0DsQ1J.jpg?quality=95&crop=200,0,880,880&as=32x32,48x48,72x72,108x108,160x160,240x240,360x360,480x480,540x540,640x640,720x720&ava=1&u=DbHfefPjIeIidgr11t0FD9oX3fHcWXq7DpKXo811gPc&cs=200x200',
  roles: [
    { _id: '6038a8761dad273c2f5a4d28', system_name: 'user-service', role_name: 'admin', role_title: 'Администратор' },
    { _id: '6038a8761dad273c2f5a4d37', system_name: 'adp', role_name: 'admin', role_title: 'Администратор' },
    { _id: '6038a8761dad273c2f5a4d50', system_name: 'office_notes', role_name: 'initiator', role_title: 'Инициатор' },
    { _id: '603f5651f8ffbc3cca1e15a2', system_name: 'output_automation', role_name: 'employee', role_title: 'Сотрудник' },
    { _id: '63037baec099a5b2d0051673', system_name: 'stamps', role_name: 'technologist', role_title: 'Технолог' },
    { _id: '63037baec099a5b2d0051674', system_name: 'stamps', role_name: 'dispatch_department_employee', role_title: 'Сотрудник отдела отправки' },
    { _id: '63037baec099a5b2d0051675', system_name: 'stamps', role_name: 'administrator', role_title: 'Администратор' },
    { _id: '6371ed0ed96c8663220449e2', system_name: 'adp3', role_name: 'administrator', role_title: 'Администратор' },
    { _id: '6821fc098b06e3721d1aa5bd', system_name: 'stamps', role_name: 'creator', role_title: 'Сотрудник с правами на заведение заявки' },
    { _id: '691c7b53cc654f0b5907d4cf', system_name: 'stamps', role_name: 'bid_creator_control', role_title: 'Контроль создания заявок' },
    { _id: '691ec51f59f1aa456d194f24', system_name: 'stamps', role_name: 'sending_operator', role_title: 'Оператор отправки' },
    { _id: '6943aae6ebab1153fb77468c', system_name: 'stamps', role_name: 'access_to_metrics', role_title: 'Доступ к метрикам' }
  ],
  publisher: 'eksmo'
}

// ИНФОБЕЗ
// Сервер должен ставить cookie SameSite=Strict HttpOnly
function refreshCookieHeader(value: string, maxAgeSec: number) {
  const enc = encodeURIComponent(value)
  return `refresh_token=${enc}; Path=/; SameSite=Lax; Max-Age=${maxAgeSec}`
}

function clearRefreshCookieHeader() {
  return `refresh_token=; Path=/; SameSite=Lax; Max-Age=0`
}

function refreshTokenFromCookie(cookieHeader: string | null): string | undefined {
  if (!cookieHeader) return undefined
  const m = cookieHeader.match(/(?:^|;\s*)refresh_token=([^;]*)/)
  const raw = m?.[1] !== undefined ? decodeURIComponent(m[1]) : undefined
  if (!raw || raw.length === 0) return undefined
  return raw
}

export const hostHandlers: RequestHandler[] = [
  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as LoginBody
    if (!body?.email || !body?.password) {
      return HttpResponse.json({ message: 'Invalid credentials payload' }, { status: 400 })
    }

    return HttpResponse.json(
      {
        accessToken: MOCK_ACCESS_TOKEN,
        user: MOCK_USER_DATA
      },
      { headers: { 'set-cookie': refreshCookieHeader(MOCK_REFRESH_TOKEN, 60 * 60 * 24 * 30) } }
    )
  }),

  http.post('/api/auth/logout', () => {
    return HttpResponse.json(
      { ok: true },
      { headers: { 'set-cookie': clearRefreshCookieHeader() } }
    )
  }),

  http.get('/user-data', () => {
    return HttpResponse.json(MOCK_USER_DATA)
  }),

  http.get('/api/auth/me', ({ request }) => {
    const authHeader = request.headers.get('authorization') ?? ''

    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    return HttpResponse.json({
      id: '1',
      email: 'test@test.com',
      name: 'Dev User'
    })
  }),

  http.post('/api/auth/refresh', ({ request }) => {
    const refresh = refreshTokenFromCookie(request.headers.get('cookie'))
    if (!refresh || refresh !== MOCK_REFRESH_TOKEN) {
      return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 })
    }

    return HttpResponse.json(
      {
        accessToken: MOCK_ACCESS_TOKEN,
        user: { id: '1', email: 'test@test.com', name: 'Dev User' }
      },
      { headers: { 'set-cookie': refreshCookieHeader(MOCK_REFRESH_TOKEN, 60 * 60 * 24 * 30) } }
    )
  })
]
