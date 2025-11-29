'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { getToken, getCurrentUser, login as apiLogin } from '@/lib/api'
import { getOrCreateGuestCredentials } from '@/lib/credentials'

export interface User {
  id: string
  username: string
  createdAt: Date
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const token = getToken()
      if (token) {
        const response = await getCurrentUser(token)
        setUser(response.user)
      }
    } catch (error) {
      console.error('Auth check failed:', error)
      // If token is invalid, remove it
      localStorage.removeItem('syncwrite_token')
    } finally {
      setLoading(false)
    }
  }

  const login = async (username: string, password: string) => {
    try {
      const response = await apiLogin(username, password)
      setUser(response.user)
      router.push('/')
      return response
    } catch (error) {
      throw error
    }
  }

  const logout = () => {
    localStorage.removeItem('syncwrite_token')
    setUser(null)
    router.push('/auth/login')
  }

  const tryAutoLogin = async () => {
    try {
      const credentials = getOrCreateGuestCredentials()
      const response = await apiLogin(credentials.username, credentials.password)
      setUser(response.user)
      router.push('/')
    } catch (error) {
      console.error('Auto login failed:', error)
      // Don't redirect on auto login failure, just show the login page
    }
  }

  return {
    user,
    loading,
    login,
    logout,
    checkAuth,
    tryAutoLogin
  }
}