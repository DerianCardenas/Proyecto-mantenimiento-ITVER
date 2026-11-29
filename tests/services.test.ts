import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock de la capa HTTP (api.ts) para verificar URLs y efectos de los servicios.
const http = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  del: vi.fn(),
  getPaginated: vi.fn(),
}))

vi.mock('@/services/api', () => http)

import { useAuthService } from '@/services/auth.service'
import { useTicketService } from '@/services/ticket.service'

beforeEach(() => {
  localStorage.clear()
  Object.values(http).forEach((fn) => fn.mockReset())
})

describe('auth.service', () => {
  it('login hace POST a /auth/login y persiste token y usuario', async () => {
    const user = { id: 'u1', email: 'a@itver.mx', role: 'admin' }
    http.post.mockResolvedValue({ token: 'jwt-123', user })
    const { login } = useAuthService()
    const res = await login({ email: 'a@itver.mx', password: 'x' })
    expect(http.post).toHaveBeenCalledWith('/auth/login', { email: 'a@itver.mx', password: 'x' })
    expect(localStorage.getItem('token')).toBe('jwt-123')
    expect(JSON.parse(localStorage.getItem('user')!).id).toBe('u1')
    expect(res.token).toBe('jwt-123')
  })

  it('logout elimina token y usuario', () => {
    localStorage.setItem('token', 't')
    localStorage.setItem('user', '{}')
    const { logout } = useAuthService()
    logout()
    expect(localStorage.getItem('token')).toBeNull()
    expect(localStorage.getItem('user')).toBeNull()
  })

  it('getCurrentUser hace GET a /auth/me', async () => {
    http.get.mockResolvedValue({ id: 'u1' })
    const { getCurrentUser } = useAuthService()
    await getCurrentUser()
    expect(http.get).toHaveBeenCalledWith('/auth/me')
  })
})

describe('ticket.service', () => {
  it('getTickets usa getPaginated con /tickets', async () => {
    http.getPaginated.mockResolvedValue({ data: [], total: 0, page: 1, limit: 10, totalPages: 0 })
    const { getTickets } = useTicketService()
    await getTickets({ status: 'pending' } as any)
    expect(http.getPaginated).toHaveBeenCalledWith('/tickets', { status: 'pending' })
  })

  it('updateStatus hace PATCH a /tickets/:id/status', async () => {
    http.patch.mockResolvedValue({ id: 't1' })
    const { updateStatus } = useTicketService()
    await updateStatus('t1', 'resolved')
    expect(http.patch).toHaveBeenCalledWith('/tickets/t1/status', { status: 'resolved' })
  })

  it('getDownloadUrl codifica el fileKey en la URL', async () => {
    http.get.mockResolvedValue({ downloadUrl: 'u', document: {} })
    const { getDownloadUrl } = useTicketService()
    await getDownloadUrl('carpeta/archivo con espacio.pdf')
    expect(http.get).toHaveBeenCalledWith('/documents/download/carpeta%2Farchivo%20con%20espacio.pdf')
  })
})
