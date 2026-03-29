export interface UserRole {
  _id: string
  system_name: string
  role_name: string
  role_title: string
}

export interface User {
  id: string
  email: string
  name: string
  short_name?: string
  bitrix_id?: string
  ldap?: string
  photo?: string
  roles?: readonly UserRole[]
  publisher?: string
}
