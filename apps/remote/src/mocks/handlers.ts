import { HttpResponse, http, type RequestHandler } from 'mock-api/msw'

export const remoteHandlers: RequestHandler[] = [
  http.get('/api/remote/health', () => {
    return HttpResponse.json({ status: 'ok', app: 'remote' })
  })
]
