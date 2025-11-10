import { createContext, useContext, useState, useEffect } from 'react'
import axios from 'axios'

const AuthContext = createContext(null)

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'

export function AuthProvider({ children }) {
  const [sessionToken, setSessionToken] = useState(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  // Check for existing session on mount (in-memory only, no localStorage)
  useEffect(() => {
    // Session is only in memory, so it will be lost on refresh
    // This is by design per requirements
  }, [])

  const login = async (li_at, jsessionid) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        li_at,
        jsessionid
      })

      if (response.data.success) {
        const token = response.data.sessionToken
        setSessionToken(token)
        setIsAuthenticated(true)
        return token
      } else {
        throw new Error(response.data.message || 'Login failed')
      }
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Login failed'
      throw new Error(message)
    }
  }

  const logout = async () => {
    if (sessionToken) {
      try {
        await axios.post(
          `${API_BASE_URL}/auth/logout`,
          {},
          {
            headers: {
              Authorization: `Bearer ${sessionToken}`
            }
          }
        )
      } catch (error) {
        console.error('Logout error:', error)
      }
    }
    setSessionToken(null)
    setIsAuthenticated(false)
  }

  const value = {
    sessionToken,
    isAuthenticated,
    login,
    logout
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

