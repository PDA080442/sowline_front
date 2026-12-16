<template>
  <header class="topbar">
    <div class="topbar__titles">
      <nav class="topbar__crumbs" aria-label="Навигационная цепочка">
        <template v-for="(crumb, index) in nav.crumbs" :key="crumb.title">
          <RouterLink v-if="crumb.to" :to="crumb.to">{{ crumb.title }}</RouterLink>
          <span v-else aria-current="page">{{ crumb.title }}</span>
          <span v-if="index < nav.crumbs.length - 1" class="topbar__sep" aria-hidden="true">/</span>
        </template>
      </nav>
      <p class="topbar__title">{{ nav.title }}</p>
    </div>

    <form class="topbar__search" role="search" @submit.prevent="run">
      <v-text-field
        v-model="query"
        density="compact"
        hide-details
        placeholder="Шаблоны, источники, прогоны"
        prepend-inner-icon="mdi-magnify"
        variant="outlined"
        aria-label="Поиск по workspace"
        @update:model-value="run"
      />
      <ul v-if="hits.length" class="topbar__hits">
        <li v-for="hit in hits" :key="hit.id">
          <RouterLink :to="hit.to" @click="clear">
            <strong>{{ hit.title }}</strong>
            <small>{{ hit.subtitle }}</small>
          </RouterLink>
        </li>
      </ul>
    </form>

    <div class="topbar__actions">
      <v-menu>
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" variant="text" class="text-none" prepend-icon="mdi-hexagon-multiple-outline">
            {{ workspaceName }}
          </v-btn>
        </template>
        <v-list density="compact">
          <v-list-item
            v-for="workspace in workspaces"
            :key="workspace.id"
            :title="workspace.name"
            :active="workspace.id === workspaceStore.currentWorkspaceId"
            @click="chooseWorkspace(workspace.id)"
          />
          <v-list-item title="Все workspace" to="/workspace/select" />
        </v-list>
      </v-menu>
      <NotificationBell inline />
      <v-menu>
        <template #activator="{ props: menuProps }">
          <v-btn v-bind="menuProps" icon variant="text" :aria-label="`Меню ${identity.name}`">
            <v-avatar size="32" color="primary">
              <span class="text-caption font-weight-bold">{{ identity.initials }}</span>
            </v-avatar>
          </v-btn>
        </template>
        <v-list density="compact">
          <v-list-item :title="identity.name" :subtitle="authStore.profile?.email" />
          <v-list-item title="Настройки уведомлений" to="/notifications/preferences" />
          <v-list-item
            :title="themeStore.mode === 'dark' ? 'Светлая тема' : 'Тёмная тема'"
            @click="themeStore.toggle"
          />
          <v-list-item title="Выйти" @click="logout" />
        </v-list>
      </v-menu>
    </div>
  </header>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import NotificationBell from '@/components/common/NotificationBell.vue'
import { useCommandSearch } from '@/composables/useCommandSearch'
import { useWorkspace } from '@/composables/useWorkspace'
import { identityFromEmail } from '@/models/identity'
import { navigationFor } from '@/models/navigation'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'
import { useWorkspaceStore } from '@/stores/workspace'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces, handleSelectWorkspace } = useWorkspace()
const { query, hits, run, clear } = useCommandSearch()

const nav = computed(() => navigationFor(route.path))
const identity = computed(() => identityFromEmail(authStore.profile?.email))
const workspaces = computed(() => workspaceStore.workspaces)
const workspaceName = computed(() => workspaceStore.selectedWorkspace?.name ?? 'Workspace')

const chooseWorkspace = (id: string) => {
  const item = workspaceStore.workspaces.find((workspace) => workspace.id === id)
  if (item) workspaceStore.setCurrentRole(item.role)
  void handleSelectWorkspace(id)
}

const logout = () => {
  authStore.logout()
  void router.push({ name: 'auth-login' })
}

onMounted(() => {
  void authStore.ensureProfile()
  if (workspaceStore.workspaces.length === 0) void handleFetchWorkspaces()
})
</script>

<style scoped>
.topbar {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 64px;
  padding: 8px 20px;
  border-bottom: 1px solid var(--sl-border);
  background: var(--sl-surface);
}

.topbar__titles {
  min-width: 160px;
}

.topbar__crumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  color: var(--sl-muted);
  font-size: 0.75rem;
}

.topbar__crumbs a {
  color: var(--sl-primary);
  text-decoration: none;
}

.topbar__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--sl-text);
}

.topbar__search {
  position: relative;
  flex: 1;
  max-width: 420px;
}

.topbar__hits {
  position: absolute;
  z-index: 6;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  margin: 0;
  padding: 6px;
  list-style: none;
  border: 1px solid var(--sl-border);
  border-radius: 12px;
  background: var(--sl-surface);
  box-shadow: var(--sl-shadow);
}

.topbar__hits a {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 8px;
  color: var(--sl-text);
  text-decoration: none;
  border-radius: 8px;
}

.topbar__hits a:hover {
  background: var(--sl-hover);
}

.topbar__actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
}

@media (max-width: 800px) {
  .topbar {
    flex-wrap: wrap;
    padding: 8px 12px;
  }

  .topbar__search {
    order: 3;
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
