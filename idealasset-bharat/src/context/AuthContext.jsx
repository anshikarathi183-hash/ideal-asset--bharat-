import { createContext, useContext, useEffect, useState } from 'react'
import { apiRequest, getStoredToken, setStoredToken } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [institution, setInstitution] = useState(null)
  const [loading, setLoading] = useState(Boolean(getStoredToken()))

  const refreshUser = async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setInstitution(null)
      setLoading(false)
      return null
    }
    try {
      const data = await apiRequest('/api/auth/me')
      setUser(data.user)
      setInstitution(data.institution || null)
      return data
    } catch {
      setStoredToken(null)
      setUser(null)
      setInstitution(null)
      return null
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refreshUser()
  }, [])

  const login = async (credentials) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: credentials,
    })
    setStoredToken(data.token)
    setUser(data.user)
    setInstitution(data.institution || null)
    return data
  }

  const register = async (payload) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: payload,
    })
    setStoredToken(data.token)
    setUser(data.user)
    setInstitution(data.institution || null)
    return data
  }

  const registerInstitution = async (payload) => {
    const data = await apiRequest('/api/institutions/register', {
      method: 'POST',
      body: payload,
    })
    setStoredToken(data.token)
    setUser(data.user)
    setInstitution(data.institution || null)
    return data
  }

  const logout = async () => {
    try {
      if (getStoredToken()) {
        await apiRequest('/api/auth/logout', { method: 'POST' })
      }
    } catch {
      // Clear local session even if server request fails
    } finally {
      setStoredToken(null)
      setUser(null)
      setInstitution(null)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        institution,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        registerInstitution,
        logout,
        refreshUser,
        setUser,
        setInstitution,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
