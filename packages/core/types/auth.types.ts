import type { User, UserRole } from './user.types'

export interface AuthState {
  isAuthenticated: boolean
  user: User | null
  accessToken: string | null
}

export interface AuthStatus {
  isAuthenticated: boolean
  roles: readonly UserRole[]
}

export interface AuthSession {
  accessToken?: string
  refreshToken?: string
  user?: User | null
}
