// Shapes of the Graft DTOs returned by backend/graft_api.py (after plain()).
// Empty string ("") is used where the upstream OpenAPI schema had null.

export type Token = { access_token: string; token_type: string }
export type Message = { message: string }

export type UserPublic = {
  id: string
  email: string
  is_active: boolean
  is_superuser: boolean
  full_name: string
  created_at: string
}
export type UsersPublic = { data: UserPublic[]; count: number }

export type ItemPublic = {
  id: string
  title: string
  description: string
  owner_id: string
  created_at: string
}
export type ItemsPublic = { data: ItemPublic[]; count: number }

// Inputs (same field names as the upstream request bodies)
export type AccessToken = { username: string; password: string }
export type UserRegister = {
  email: string
  password: string
  full_name?: string
}
export type UserCreate = {
  email: string
  password: string
  full_name?: string
  is_active?: boolean
  is_superuser?: boolean
}
export type UserUpdate = {
  email?: string
  password?: string
  full_name?: string
  is_active?: boolean
  is_superuser?: boolean
}
export type UserUpdateMe = { full_name?: string; email?: string }
export type UpdatePassword = { current_password: string; new_password: string }
export type ItemCreate = { title: string; description?: string }
export type ItemUpdate = { title?: string; description?: string }
