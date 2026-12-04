import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { resolveNavigation } from './guard'

const LoginView = () => import('@/views/LoginView.vue')
const RegisterView = () => import('@/views/RegisterView.vue')
const ForgotPasswordView = () => import('@/views/ForgotPasswordView.vue')
const ResetPasswordView = () => import('@/views/ResetPasswordView.vue')
const DashboardView = () => import('@/views/DashboardView.vue')
const TicketsView = () => import('@/views/TicketsView.vue')
const TicketDetailView = () => import('@/views/TicketDetailView.vue')
const TicketFormView = () => import('@/views/TicketFormView.vue')
const TechniciansView = () => import('@/views/TechniciansView.vue')
const ChangePasswordView = () => import('@/views/ChangePasswordView.vue')
const NotFoundView = () => import('@/views/NotFoundView.vue')

const routes = [
  { path: '/login', name: 'Login', component: LoginView, meta: { requiresAuth: false } },
  { path: '/register', name: 'Register', component: RegisterView, meta: { requiresAuth: false } },
  { path: '/forgot-password', name: 'ForgotPassword', component: ForgotPasswordView, meta: { requiresAuth: false } },
  { path: '/reset-password', name: 'ResetPassword', component: ResetPasswordView, meta: { requiresAuth: false } },
  { path: '/change-password', name: 'ChangePassword', component: ChangePasswordView, meta: { requiresAuth: true } },
  { path: '/', name: 'Dashboard', component: DashboardView, meta: { requiresAuth: true } },
  { path: '/technicians', name: 'Technicians', component: TechniciansView, meta: { requiresAuth: true, adminOnly: true } },
  { path: '/tickets', name: 'Tickets', component: TicketsView, meta: { requiresAuth: true } },
  { path: '/tickets/:id', name: 'TicketDetail', component: TicketDetailView, meta: { requiresAuth: true } },
  { path: '/tickets/new', name: 'TicketNew', component: TicketFormView, meta: { requiresAuth: true, permission: 'createTicket' } },
  { path: '/tickets/:id/edit', name: 'TicketEdit', component: TicketFormView, meta: { requiresAuth: true, permission: 'editTicket' } },
  { path: '/:pathMatch(.*)*', name: 'NotFound', component: NotFoundView }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  await authStore.loadUser()

  return resolveNavigation(
    { name: to.name, fullPath: to.fullPath, meta: to.meta as { requiresAuth?: boolean; adminOnly?: boolean; permission?: 'createTicket' | 'editTicket' } },
    {
      isAuthenticated: authStore.isAuthenticated,
      isAdmin: authStore.isAdmin,
      mustChangePassword: Boolean(authStore.user?.mustChangePassword),
      canCreateTickets: authStore.canCreateTickets,
      canEditTickets: authStore.canEditTickets,
    }
  )
})

export default router
