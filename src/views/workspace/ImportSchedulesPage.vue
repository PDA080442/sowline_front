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
      <section class="schedules-page__windows" aria-labelledby="windows-title">
        <h2 id="windows-title">Окна публикации</h2>
        <p v-if="windows.length === 0">Окон нет: публикация разрешена в любое время.</p>
        <ul v-else>
          <li v-for="item in windows" :key="item.id">
            {{ item.timezone }}, {{ formatMinute(item.start_minute) }}–{{ formatMinute(item.end_minute) }}, {{ formatWeekdays(item.days_of_week) }}
          </li>
        </ul>
        <v-btn v-if="canEdit" variant="outlined" class="text-none" @click="windowOpen = true">Добавить окно</v-btn>
      </section>
      <v-dialog v-model="windowOpen" max-width="520" class="workspace-dialog">
        <v-card rounded="xl" class="pa-6">
          <h2>Окно публикации</h2>
          <v-text-field v-model.number="startHour" type="number" min="0" max="23" label="С часа" variant="outlined" />
          <v-text-field v-model.number="endHour" type="number" min="1" max="24" label="До часа" variant="outlined" />
          <div class="schedules-page__actions">
            <v-btn variant="outlined" class="text-none" @click="windowOpen = false">Отмена</v-btn>
            <v-btn color="primary" class="text-none" @click="saveWindow">Сохранить</v-btn>
          </div>
        </v-card>
      </v-dialog>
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
import { formatWeekdays } from '@/models/schedule'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type { ImportTemplate, ScheduleTrigger } from '@/types'

const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const templatesApi = useTemplatesApi()
const { schedules, windows, loading, error, handleFetchSchedules, handleCreateSchedule, handleFetchWindows, handleCreateWindow } = useImports()
const templates = ref<ImportTemplate[]>([])
const createOpen = ref(false)
const windowOpen = ref(false)
const startHour = ref(9)
const endHour = ref(18)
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

const formatMinute = (minute: number) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`

const saveWindow = async () => {
  const created = await handleCreateWindow({
    connection_id: null,
    timezone: 'UTC',
    days_of_week: [0, 1, 2, 3, 4],
    start_minute: startHour.value * 60,
    end_minute: endHour.value * 60,
    requests_per_window: 20,
    window_seconds: 1,
    enabled: true,
  })
  if (created) windowOpen.value = false
}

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
  await handleFetchWindows()
})
</script>

<style scoped>
.schedules-page h1, .schedules-page h2 { margin: 8px 0; color: #1c1917; }
.schedules-page p { color: #78716c; }
.schedules-page__header, .schedules-page__actions { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
.schedules-page__actions { justify-content: flex-end; }
@media (max-width: 800px) { .schedules-page__header { flex-direction: column; } }
</style>
