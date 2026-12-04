import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User, LoginPayload, RegisterPayload, SignupPayload } from '@/types'
import { useAuthService } from '@/services/auth.service'
import { useTicketsStore } from './tickets'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isAuthenticated = ref(false)
  const initialized = ref(false)

  const { login: authLogin, register: authRegister, signup: authSignup, logout: authLogout, getCurrentUser, changePassword: authChangePassword } = useAuthService()

  const userRole = computed(() => user.value?.role ?? '')
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isTechnician = computed(() => user.value?.role === 'technician')
  const canCreateTickets = computed(() => isAdmin.value || Boolean(user.value?.canCreateTickets))
  const canEditTickets = computed(() => isAdmin.value || Boolean(user.value?.canEditTickets))

  async function login(credentials: LoginPayload) {
    const response = await authLogin({
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
    })
    useTicketsStore().clearSessionData()
    user.value = response.user
    isAuthenticated.value = true
    initialized.value = true
  }

  async function register(data: RegisterPayload) {
    const newUser = await authRegister(data)
    return newUser
  }

  async function signup(data: SignupPayload) {
    return authSignup(data)
  }

  function logout() {
    authLogout()
    user.value = null
    isAuthenticated.value = false
    initialized.value = true
    useTicketsStore().clearSessionData()
  }

  async function loadUser(force = false) {
    // Siempre verificar primero si el token sigue presente en localStorage
    // (evita que pestañas abiertas o navegación tras cerrar sesión mantengan estado en memoria).
    if (!localStorage.getItem('token')) {
      user.value = null
      isAuthenticated.value = false
      initialized.value = true
      return
    }
    if (initialized.value && isAuthenticated.value && !force) return
    try {
      const u = await getCurrentUser()
      user.value = u
      isAuthenticated.value = true
    } catch {
      logout()
    } finally {
      initialized.value = true
    }
  }

  async function changePassword(password: string) {
    const updatedUser = await authChangePassword(password)
    user.value = updatedUser
    isAuthenticated.value = true
    initialized.value = true
  }

  return { user, isAuthenticated, initialized, userRole, isAdmin, isTechnician, canCreateTickets, canEditTickets, login, register, signup, logout, loadUser, changePassword }
})
