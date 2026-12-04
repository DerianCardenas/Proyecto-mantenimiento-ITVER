import { describe, it, expect } from 'vitest'
import { resolveNavigation, type GuardAuthState } from '@/router/guard'

const anon: GuardAuthState = { isAuthenticated: false, isAdmin: false, mustChangePassword: false }
const admin: GuardAuthState = { isAuthenticated: true, isAdmin: true, mustChangePassword: false }
const tech: GuardAuthState = { isAuthenticated: true, isAdmin: false, mustChangePassword: false }
const techMustChange: GuardAuthState = { isAuthenticated: true, isAdmin: false, mustChangePassword: true }

const route = (name: string, meta: Record<string, unknown> = {}, fullPath = '/') => ({ name, fullPath, meta } as any)

describe('resolveNavigation (guarda de router)', () => {
  it('redirige a Login con redirect cuando la ruta requiere auth y no hay sesión', () => {
    const r = resolveNavigation(route('Tickets', { requiresAuth: true }, '/tickets'), anon)
    expect(r).toEqual({ name: 'Login', query: { redirect: '/tickets' } })
  })

  it('permite rutas públicas sin sesión', () => {
    expect(resolveNavigation(route('Login', { requiresAuth: false }), anon)).toBe(true)
    expect(resolveNavigation(route('ForgotPassword', { requiresAuth: false }), anon)).toBe(true)
    expect(resolveNavigation(route('ResetPassword', { requiresAuth: false }), anon)).toBe(true)
  })

  it('fuerza ChangePassword cuando el usuario debe cambiar contraseña', () => {
    expect(resolveNavigation(route('Dashboard', { requiresAuth: true }), techMustChange)).toEqual({ name: 'ChangePassword' })
  })

  it('saca de ChangePassword si ya no necesita cambiarla', () => {
    expect(resolveNavigation(route('ChangePassword', { requiresAuth: true }), tech)).toEqual({ name: 'Dashboard' })
  })

  it('bloquea rutas adminOnly para no administradores', () => {
    expect(resolveNavigation(route('Technicians', { requiresAuth: true, adminOnly: true }), tech)).toEqual({ name: 'Dashboard' })
  })

  it('permite rutas adminOnly a administradores', () => {
    expect(resolveNavigation(route('Technicians', { requiresAuth: true, adminOnly: true }), admin)).toBe(true)
  })

  it('redirige fuera de Login, Register y recuperación a un usuario ya autenticado', () => {
    expect(resolveNavigation(route('Login', { requiresAuth: false }), admin)).toEqual({ name: 'Dashboard' })
    expect(resolveNavigation(route('Register', { requiresAuth: false }), admin)).toEqual({ name: 'Dashboard' })
    expect(resolveNavigation(route('ForgotPassword', { requiresAuth: false }), admin)).toEqual({ name: 'Dashboard' })
    expect(resolveNavigation(route('ResetPassword', { requiresAuth: false }), admin)).toEqual({ name: 'Dashboard' })
    expect(resolveNavigation(route('Login', { requiresAuth: false }), techMustChange)).toEqual({ name: 'ChangePassword' })
  })

  it('controla permisos de crear/editar tickets para técnicos', () => {
    const techCreator: GuardAuthState = { ...tech, canCreateTickets: true }
    const techEditor: GuardAuthState = { ...tech, canEditTickets: true }
    expect(resolveNavigation(route('TicketNew', { requiresAuth: true, permission: 'createTicket' }), tech)).toEqual({ name: 'Dashboard' })
    expect(resolveNavigation(route('TicketNew', { requiresAuth: true, permission: 'createTicket' }), techCreator)).toBe(true)
    expect(resolveNavigation(route('TicketEdit', { requiresAuth: true, permission: 'editTicket' }), tech)).toEqual({ name: 'Dashboard' })
    expect(resolveNavigation(route('TicketEdit', { requiresAuth: true, permission: 'editTicket' }), techEditor)).toBe(true)
    expect(resolveNavigation(route('TicketNew', { requiresAuth: true, permission: 'createTicket' }), admin)).toBe(true)
  })
})
