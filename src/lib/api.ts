const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || ''

export interface LoginResponse {
  token: string
  user: {
    id: string
    username: string
  }
}

export interface UserInfoResponse {
  user: {
    id: string
    username: string
    createdAt: Date
  }
}

/**
 * Login with username and password
 */
export async function login(username: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || '登录失败')
  }

  return response.json()
}

/**
 * Get current user info
 */
export async function getCurrentUser(token: string): Promise<UserInfoResponse> {
  const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || '获取用户信息失败')
  }

  return response.json()
}

/**
 * Store token in localStorage
 */
export function storeToken(token: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('syncwrite_token', token)
  }
}

/**
 * Get token from localStorage
 */
export function getToken(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('syncwrite_token')
  }
  return null
}

/**
 * Remove token from localStorage
 */
export function removeToken(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('syncwrite_token')
  }
}

/**
 * Check if user is logged in
 */
export function isLoggedIn(): boolean {
  return getToken() !== null
}