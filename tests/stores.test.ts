import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

// Mocks de los servicios (hoisted para el vi.mock).
const svc = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getCurrentUser: vi.fn(),
  changePassword: vi.fn(),
  getTickets: vi.fn(),
  createTicket: vi.fn(),
}))

vi.mock('@/services/auth.service', () => ({
  useAuthService: () => ({
    login: svc.login,
    register: svc.register,
    logout: svc.logout,
    getCurrentUser: svc.getCurrentUser,
    changePassword: svc.changePassword,
  }),
}))

vi.mock('@/services/ticket.service', () => ({
  useTicketService: () => ({
    getTickets: svc.getTickets,
    getTicket: vi.fn(),
    createTicket: svc.createTicket,
    updateTicket: vi.fn(),
    updateStatus: vi.fn(),
    deleteTicket: vi.fn(),
    getStats: vi.fn(),
    uploadDocument: vi.fn(),
    getDocuments: vi.fn(),
  }),
}))

import { useAuthStore } from '@/stores/auth'
import { useTicketsStore } from '@/stores/tickets'

const adminUser = { id: 'u1', username: 'admin', email: 'a@itver.mx', role: 'admin', fullName: 'Admin', isActive: true, mustChangePassword: false }

beforeEach(() => {
  setActivePinia(createPinia())
  localStorage.clear()
  Object.values(svc).forEach((fn) => fn.mockReset())
})

describe('auth store', () => {
  it('login guarda el usuario y marca sesión activa', async () => {
    svc.login.mockResolvedValue({ token: 't', user: adminUser })
    const store = useAuthStore()
    await store.login({ email: 'a@itver.mx', password: 'x' })
    expect(store.isAuthenticated).toBe(true)
    expect(store.user?.email).toBe('a@itver.mx')
    expect(store.isAdmin).toBe(true)
  })

  it('logout limpia el estado', async () => {
    svc.login.mockResolvedValue({ token: 't', user: adminUser })
    const store = useAuthStore()
    await store.login({ email: 'a@itver.mx', password: 'x' })
    store.logout()
    expect(store.isAuthenticated).toBe(false)
    expect(store.user).toBeNull()
    expect(svc.logout).toHaveBeenCalled()
  })

  it('loadUser sin token deja la sesión cerrada y no llama a la API', async () => {
    const store = useAuthStore()
    await store.loadUser()
    expect(store.isAuthenticated).toBe(false)
    expect(svc.getCurrentUser).not.toHaveBeenCalled()
  })

  it('loadUser con token restaura la sesión desde getCurrentUser', async () => {
    localStorage.setItem('token', 'abc')
    svc.getCurrentUser.mockResolvedValue(adminUser)
    const store = useAuthStore()
    await store.loadUser()
    expect(svc.getCurrentUser).toHaveBeenCalled()
    expect(store.isAuthenticated).toBe(true)
    expect(store.user?.id).toBe('u1')
  })

  it('loadUser cierra sesión si getCurrentUser falla (token inválido)', async () => {
    localStorage.setItem('token', 'bad')
    svc.getCurrentUser.mockRejectedValue(new Error('401'))
    const store = useAuthStore()
    await store.loadUser()
    expect(store.isAuthenticated).toBe(false)
  })
})

describe('tickets store', () => {
  it('loadTickets llena tickets/total/totalPages desde el servicio', async () => {
    svc.getTickets.mockResolvedValue({ data: [{ id: 't1' }], total: 1, totalPages: 1, page: 1, limit: 10 })
    const store = useTicketsStore()
    await store.loadTickets()
    expect(store.tickets).toHaveLength(1)
    expect(store.total).toBe(1)
    expect(store.totalPages).toBe(1)
  })

  it('setFilters mezcla los filtros existentes', () => {
    const store = useTicketsStore()
    store.setFilters({ status: 'pending' })
    expect(store.filters.status).toBe('pending')
    expect(store.filters.limit).toBe(10)
  })

  it('create antepone el nuevo ticket a la lista', async () => {
    svc.createTicket.mockResolvedValue({ id: 'nuevo' })
    const store = useTicketsStore()
    await store.create({ title: 'x', description: 'y' })
    expect(store.tickets[0].id).toBe('nuevo')
  })
})
