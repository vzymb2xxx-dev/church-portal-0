const API_BASE = import.meta.env.VITE_API_URL ?? ''

export interface User {
  id: number
  name: string
  email: string
}

export interface LoginResponse {
  token: string
  user: User
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(data.message ?? 'Login failed')
  }

  return response.json()
}

export async function fetchUser(token: string): Promise<User> {
  const response = await fetch(`${API_BASE}/api/user`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    throw new Error('Session expired')
  }

  return response.json()
}

export async function logout(token: string): Promise<void> {
  await fetch(`${API_BASE}/api/logout`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  })
}

export const TOKEN_KEY = 'church_portal_token'
