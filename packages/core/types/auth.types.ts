import type { User } from './user.types'

export interface AuthSession {
  isAuthenticated: boolean
  user: User | null
}

export interface AuthTokens {
  accessToken?: string
  refreshToken?: string
}
