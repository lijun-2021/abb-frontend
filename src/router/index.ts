import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { pinia } from '@/stores/pinia'
import AppShell from '@/components/AppShell.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
    {
      path: '/',
      component: AppShell,
      meta: { requiresAuth: true },
      children: [
        { path: '', redirect: { name: 'schedule-overview' } },
        { path: 'overview', name: 'overview', redirect: { name: 'schedule-overview' } },
        { path: 'abb/scheduling/overview', name: 'schedule-overview', component: () => import('@/views/ScheduleOverviewView.vue') },
        { path: 'abb/scheduling/dashboard', name: 'schedule-dashboard', component: () => import('@/views/ScheduleDashboardView.vue') },
        { path: 'abb/scheduling/gantt', name: 'schedule-gantt', component: () => import('@/views/ScheduleGanttView.vue') },
        { path: 'abb/scheduling/analytics', name: 'schedule-analytics', component: () => import('@/views/ScheduleAnalyticsView.vue') },
        { path: 'abb/scheduling/petri', name: 'schedule-petri', component: () => import('@/views/SchedulePetriView.vue') },
        { path: 'settings', name: 'settings', component: () => import('@/views/SettingsView.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore(pinia)
  if (!auth.ready) await auth.bootstrap()
  if (to.name === 'login' && auth.isAuthenticated) return { name: 'overview' }
  if (to.meta.requiresAuth && !auth.isAuthenticated) return { name: 'login', query: { redirect: to.fullPath } }
  if (to.meta.adminOnly && !auth.isAdmin) return { name: 'overview' }
  return true
})

export default router
