<template>
  <AppLayout>
    <div class="library-page">
      <v-btn variant="text" class="text-none" prepend-icon="mdi-arrow-left" to="/workspace/templates">К шаблонам</v-btn>
      <div class="library-page__header">
        <div>
          <h1>Библиотека шаблонов</h1>
          <p>Общие шаблоны workspace. Форк создаёт независимую копию.</p>
        </div>
      </div>
      <form class="library-page__filters" @submit.prevent="search">
        <v-text-field v-model="query" label="Поиск" variant="outlined" density="comfortable" hide-details />
        <v-text-field v-model="projectKey" label="Ключ проекта" variant="outlined" density="comfortable" hide-details />
        <v-btn type="submit" color="primary" class="text-none">Найти</v-btn>
      </form>
      <TemplatesSkeleton v-if="loading" />
      <PageErrorState v-else-if="error" :description="error" @retry="search" />
      <AppEmptyState v-else-if="library.length === 0" title="Библиотека пуста" description="Опубликованный шаблон можно открыть для команды со страницы конструктора." icon="mdi-bookshelf" />
      <div v-else class="table-scroll">
        <v-table aria-label="Общие шаблоны">
          <thead>
            <tr>
              <th scope="col">Название</th>
              <th scope="col">Проект</th>
              <th scope="col">Совместимость</th>
              <th scope="col">Проверка</th>
              <th scope="col">Метки</th>
              <th v-if="canEdit" scope="col">Действия</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in library" :key="item.id">
              <td>
                <div class="library-page__name">{{ item.name }}</div>
                <div class="library-page__meta">Автор {{ item.created_by_id || '—' }}</div>
              </td>
              <td>{{ item.jira_project_key || '—' }}</td>
              <td>{{ compatibilityLabel(item.compatibility_status) }}</td>
              <td>{{ formatSourceDateTime(item.last_validated_at) }}</td>
              <td>
                <v-chip v-if="item.is_featured" size="x-small" color="primary" variant="tonal">Избранное</v-chip>
                <v-chip v-if="item.is_recommended" size="x-small" color="success" variant="tonal">Рекомендуем</v-chip>
              </td>
              <td v-if="canEdit">
                <v-btn size="small" variant="text" class="text-none" @click="askFork(item)">Форк</v-btn>
              </td>
            </tr>
          </tbody>
        </v-table>
      </div>
      <v-dialog v-model="forkOpen" max-width="480" class="workspace-dialog">
        <v-card rounded="xl" class="pa-6">
          <h2>Форк шаблона</h2>
          <v-text-field v-model="forkName" label="Название" variant="outlined" />
          <div class="library-page__actions">
            <v-btn variant="outlined" class="text-none" @click="forkOpen = false">Отмена</v-btn>
            <v-btn color="primary" class="text-none" :loading="forking" @click="fork">Создать форк</v-btn>
          </div>
        </v-card>
      </v-dialog>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import TemplatesSkeleton from '@/components/templates/TemplatesSkeleton.vue'
import { useTemplates } from '@/composables/useTemplates'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type { ImportTemplate } from '@/types'

const router = useRouter()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const { library, loading, error, handleFetchLibrary, handleFork } = useTemplates()
const query = ref('')
const projectKey = ref('')
const forkOpen = ref(false)
const forkName = ref('')
const forking = ref(false)
const forkingTemplate = ref<ImportTemplate | null>(null)
const canEdit = computed(() => workspaceStore.canManageSources)

const compatibilityLabel = (status: string) => {
  if (status === 'compatible') return 'Совместим'
  if (status === 'incompatible') return 'Нужна миграция'
  return 'Не проверен'
}

const search = () => handleFetchLibrary({ q: query.value.trim() || undefined, project_key: projectKey.value.trim() || undefined })

const askFork = (item: ImportTemplate) => {
  forkingTemplate.value = item
  forkName.value = `${item.name} (форк)`
  forkOpen.value = true
}

const fork = async () => {
  if (!forkingTemplate.value || !forkName.value.trim()) return
  forking.value = true
  try {
    const created = await handleFork(forkingTemplate.value.id, forkName.value.trim())
    if (created) {
      forkOpen.value = false
      router.push(`/workspace/templates/${created.id}`)
    }
  } finally {
    forking.value = false
  }
}

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  await workspaceStore.resolveCurrentRole()
  await search()
})
</script>

<style scoped>
.library-page h1 { margin: 8px 0; color: #1c1917; }
.library-page p, .library-page__meta { color: #78716c; }
.library-page__name { font-weight: 600; color: #1c1917; }
.library-page__filters, .library-page__actions { display: flex; gap: 12px; align-items: center; margin-bottom: 16px; }
.library-page__filters .v-text-field { max-width: 280px; }
@media (max-width: 800px) {
  .library-page__filters { flex-direction: column; align-items: stretch; }
  .library-page__filters .v-text-field { max-width: none; }
}
</style>
