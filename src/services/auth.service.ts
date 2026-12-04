import { ref } from 'vue'
import type { User, LoginPayload, LoginResponse, RegisterPayload, SignupPayload } from '@/types'
import { post, get } from './api'

export const useAuthService = () => {
  const login = async (credentials: LoginPayload): Promise<LoginResponse> => {
    const data = await post<LoginResponse>('/auth/login', credentials)
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    return data
  }

  const register = async (data: RegisterPayload) => {
    return post<User>('/auth/register', data)
  }

  const signup = async (data: SignupPayload) => {
    return post<User>('/auth/signup', data)
  }

  const getCurrentUser = async (): Promise<User> => {
    const user = await get<User>('/auth/me')
    localStorage.setItem('user', JSON.stringify(user))
    return user
  }

  const changePassword = async (password: string): Promise<User> => {
    const user = await post<User>('/auth/change-password', { password })
    localStorage.setItem('user', JSON.stringify(user))
    return user
  }

  const forgotPassword = async (email: string): Promise<{ sent: boolean }> => {
    return post<{ sent: boolean }>('/auth/forgot-password', { email })
  }

  const resetPassword = async (token: string, password: string): Promise<{ reset: boolean }> => {
    return post<{ reset: boolean }>('/auth/reset-password', { token, password })
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  return { login, register, signup, getCurrentUser, changePassword, forgotPassword, resetPassword, logout }
}
