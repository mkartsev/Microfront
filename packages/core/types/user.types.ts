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
  bitrix_id?: string
  ldap?: string
  short_name?: string
  photo?: string
  publisher?: string
  roles?: readonly UserRole[]
}
