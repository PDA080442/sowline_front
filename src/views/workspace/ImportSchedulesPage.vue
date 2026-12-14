<template>
  <AppLayout>
    <div class="schedules-page">
      <v-btn variant="text" class="text-none" prepend-icon="mdi-arrow-left" to="/workspace/imports">К прогонам</v-btn>
      <div class="schedules-page__header">
        <div>
          <h1>Расписания</h1>
          <p>Интервал или запуск после обновления источника. Второй publish не стартует, пока предыдущий ещё идёт.</p>
        </div>
        <v-btn v-if="canEdit" color="primary" class="text-none" @click="createOpen = true">Новое правило</v-btn>
      </div>
      <ImportsSkeleton v-if="loading" />
      <PageErrorState v-else-if="error" :description="error" @retry="handleFetchSchedules" />
      <AppEmptyState v-else-if="schedules.length === 0" title="Правил нет" description="Добавьте интервал или запуск по обновлению источника." icon="mdi-calendar-clock" :action-label="canEdit ? 'Новое правило' : undefined" @action="createOpen = true" />
      <div v-else class="table-scroll">
        <v-table aria-label="Расписания импорта">
          <thead>
            <tr>
              <th scope="col">Шаблон</th>
              <th scope="col">Триггер</th>
              <th scope="col">Режим</th>
              <th scope="col">Статус</th>
              <th scope="col">Следующий запуск</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in schedules" :key="item.id">
              <td>{{ templateName(item.template_id) }}</td>
              <td>{{ item.trigger === 'source_update' ? 'Обновление источника' : `Каждые ${item.interval_minutes} мин` }}</td>
              <td>{{ item.run_publish ? 'Dry-run и publish' : 'Только dry-run' }}</td>
              <td>{{ item.enabled ? 'Включено' : 'Выключено' }}</td>
              <td>{{ formatSourceDateTime(item.next_run_at) }}</td>
            </tr>
          </tbody>
        </v-table>
      </div>
      <v-dialog v-model="createOpen" max-width="520" class="workspace-dialog">
        <v-card rounded="xl" class="pa-6">
          <h2>Новое расписание</h2>
          <v-select v-model="templateId" :items="templates" item-title="name" item-value="id" label="Шаблон" variant="outlined" class="mt-3" />
          <v-select v-model="trigger" :items="triggers" item-title="title" item-value="value" label="Триггер" variant="outlined" />
          <v-text-field v-if="trigger === 'interval'" v-model.number="intervalMinutes" type="number" min="1" label="Интервал, минуты" variant="outlined" />
          <v-checkbox v-model="runPublish" label="После dry-run сразу публиковать" hide-details />
          <div class="schedules-page__actions">
            <v-btn variant="outlined" class="text-none" @click="createOpen = false">Отмена</v-btn>
            <v-btn color="primary" class="text-none" :loading="saving" :disabled="!templateId" @click="save">Сохранить</v-btn>
          </div>
        </v-card>
      </v-dialog>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import ImportsSkeleton from '@/components/imports/ImportsSkeleton.vue'
import { useTemplatesApi } from '@/composables/Requests'
import { useImports } from '@/composables/useImports'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type { ImportTemplate, ScheduleTrigger } from '@/types'

const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const templatesApi = useTemplatesApi()
const { schedules, loading, error, handleFetchSchedules, handleCreateSchedule } = useImports()
const templates = ref<ImportTemplate[]>([])
const createOpen = ref(false)
const saving = ref(false)
const templateId = ref('')
const trigger = ref<ScheduleTrigger>('interval')
const intervalMinutes = ref(60)
const runPublish = ref(false)
const canEdit = computed(() => workspaceStore.canManageSources)
const triggers = [
  { title: 'Интервал', value: 'interval' },
  { title: 'Обновление источника', value: 'source_update' },
]
const templateName = (id: string) => templates.value.find((item) => item.id === id)?.name ?? id

const save = async () => {
  if (!templateId.value) return
  saving.value = true
  try {
    const created = await handleCreateSchedule({
      template_id: templateId.value,
      trigger: trigger.value,
      interval_minutes: trigger.value === 'interval' ? intervalMinutes.value : undefined,
      run_publish: runPublish.value,
    })
    if (created) createOpen.value = false
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  await workspaceStore.resolveCurrentRole()
  const workspaceId = workspaceStore.currentWorkspaceId
  if (workspaceId) templates.value = await templatesApi.listTemplates(workspaceId)
  templateId.value = templates.value[0]?.id ?? ''
  await handleFetchSchedules()
})
</script>

<style scoped>
.schedules-page h1, .schedules-page h2 { margin: 8px 0; color: #1c1917; }
.schedules-page p { color: #78716c; }
.schedules-page__header, .schedules-page__actions { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
.schedules-page__actions { justify-content: flex-end; }
@media (max-width: 800px) { .schedules-page__header { flex-direction: column; } }
</style>
