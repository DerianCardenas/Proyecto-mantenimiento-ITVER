// ============================================================
// Lógica pura de navegación (extraída de beforeEach para poder testearla).
// Decide el destino según el estado de autenticación y la meta de la ruta.
// ============================================================

export interface GuardAuthState {
  isAuthenticated: boolean
  isAdmin: boolean
  mustChangePassword: boolean
  canCreateTickets?: boolean
  canEditTickets?: boolean
}

export interface GuardRoute {
  name?: string | null | symbol
  fullPath: string
  meta: { requiresAuth?: boolean; adminOnly?: boolean; permission?: 'createTicket' | 'editTicket' }
}

export type GuardResult = true | { name: string; query?: Record<string, string> }

export function resolveNavigation(to: GuardRoute, auth: GuardAuthState): GuardResult {
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'Login', query: { redirect: to.fullPath } }
  }
  if (auth.isAuthenticated && auth.mustChangePassword && to.name !== 'ChangePassword') {
    return { name: 'ChangePassword' }
  }
  if (to.name === 'ChangePassword' && !auth.mustChangePassword) {
    return { name: 'Dashboard' }
  }
  if (to.meta.adminOnly && !auth.isAdmin) {
    return { name: 'Dashboard' }
  }
  if (to.meta.permission === 'createTicket' && !auth.isAdmin && !auth.canCreateTickets) {
    return { name: 'Dashboard' }
  }
  if (to.meta.permission === 'editTicket' && !auth.isAdmin && !auth.canEditTickets) {
    return { name: 'Dashboard' }
  }
  if ((to.name === 'Login' || to.name === 'Register' || to.name === 'ForgotPassword' || to.name === 'ResetPassword') && auth.isAuthenticated) {
    return { name: auth.mustChangePassword ? 'ChangePassword' : 'Dashboard' }
  }
  return true
}
