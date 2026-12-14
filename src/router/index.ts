import { createRouter, createWebHistory } from 'vue-router'

import { getAccessToken } from '@/api/tokens'
import { useWorkspaceStore } from '@/stores/workspace'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    requiresWorkspace?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/workspace/WorkspaceDashboardPage.vue'),
    },
    {
      path: '/auth/login',
      name: 'auth-login',
      component: () => import('@/views/auth/LoginPage.vue'),
    },
    {
      path: '/auth/register',
      name: 'auth-register',
      component: () => import('@/views/auth/RegisterPage.vue'),
    },
    {
      path: '/auth/forgot-password',
      name: 'auth-forgot-password',
      component: () => import('@/views/auth/ForgotPasswordPage.vue'),
    },
    {
      path: '/auth/reset-password',
      name: 'auth-reset-password',
      component: () => import('@/views/auth/ResetPasswordPage.vue'),
    },
    {
      path: '/workspace/select',
      name: 'workspace-select',
      component: () => import('@/views/workspace/WorkspaceSelectPage.vue'),
    },
    {
      path: '/workspace/create',
      redirect: { path: '/workspace/select', query: { create: '1' } },
    },
    {
      path: '/workspace/members',
      name: 'workspace-members',
      component: () => import('@/views/workspace/WorkspaceMembersPage.vue'),
    },
    {
      path: '/notifications/preferences',
      name: 'notification-preferences',
      meta: { requiresAuth: true },
      component: () => import('@/views/workspace/NotificationPreferencesPage.vue'),
    },
    {
      path: '/notifications',
      name: 'notifications',
      meta: { requiresAuth: true },
      component: () => import('@/views/workspace/NotificationsPage.vue'),
    },
    {
      path: '/workspace/sla',
      name: 'workspace-sla',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/SlaPanelPage.vue'),
    },
    {
      path: '/workspace/history',
      name: 'workspace-history',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/ImportHistoryPage.vue'),
    },
    {
      path: '/workspace/audit',
      name: 'workspace-audit',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/AuditLogPage.vue'),
    },
    {
      path: '/workspace/imports',
      name: 'workspace-imports',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/ImportsPage.vue'),
    },
    {
      path: '/workspace/imports/schedules',
      name: 'workspace-import-schedules',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/ImportSchedulesPage.vue'),
    },
    {
      path: '/workspace/imports/:jobId',
      name: 'workspace-import-job',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/ImportJobPage.vue'),
    },
    {
      path: '/workspace/templates',
      name: 'workspace-templates',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/TemplatesPage.vue'),
    },
    {
      path: '/workspace/templates/library',
      name: 'workspace-template-library',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/TemplateLibraryPage.vue'),
    },
    {
      path: '/workspace/templates/:templateId',
      name: 'workspace-template-builder',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/TemplateBuilderPage.vue'),
    },
    {
      path: '/workspace/sources',
      name: 'workspace-sources',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/SourcesPage.vue'),
    },
    {
      path: '/workspace/sources/:kind/:sourceId',
      name: 'workspace-source-detail',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/SourceDetailPage.vue'),
    },
    {
      path: '/workspace/jira',
      name: 'workspace-jira',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/JiraConnectionsPage.vue'),
    },
    {
      path: '/workspace/jira/:connectionId',
      name: 'workspace-jira-detail',
      meta: { requiresAuth: true, requiresWorkspace: true },
      component: () => import('@/views/workspace/JiraConnectionDetailPage.vue'),
    },
    {
      path: '/invite/accept',
      name: 'invite-accept',
      component: () => import('@/views/workspace/AcceptInvitePage.vue'),
    },
    {
      path: '/forbidden',
      name: 'forbidden',
      component: () => import('@/views/errors/ForbiddenPage.vue'),
    },
  ],
})

router.beforeEach((to) => {
  if (to.meta.requiresAuth && !getAccessToken()) {
    return { name: 'auth-login', query: { redirect: to.fullPath } }
  }

  if (to.meta.requiresWorkspace) {
    const workspaceStore = useWorkspaceStore()

    if (!workspaceStore.currentWorkspaceId) {
      return { name: 'workspace-select', query: { redirect: to.fullPath } }
    }
  }

  return true
})

export default router
