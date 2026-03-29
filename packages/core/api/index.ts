import { getAccessToken, refreshSession } from '../auth'

export async function api(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  async function request(): Promise<Response> {
    const headers = new Headers(options.headers)
    const token = getAccessToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return fetch(url, {
      ...options,
      headers,
      credentials: options.credentials ?? 'include'
    })
  }

  let response = await request()

  if (response.status === 401) {
    const refreshed = await refreshSession()
    if (refreshed) {
      response = await request()
    }
  }

  return response
}
