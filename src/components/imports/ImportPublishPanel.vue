<template>
  <section class="publish-panel" aria-labelledby="publish-title">
    <div class="publish-panel__head">
      <h2 id="publish-title">Публикация</h2>
      <v-btn v-if="canEdit && canPublish" color="primary" class="text-none" @click="confirmOpen = true">Запустить импорт в Jira</v-btn>
    </div>
    <p v-if="sandbox">Режим sandbox: проект {{ sandbox }}.</p>
    <p v-if="created.length === 0">Созданные задачи появятся после публикации.</p>
    <ul v-else>
      <li v-for="item in created" :key="item.id">
        <a v-if="issueUrl(item.jira_issue_key)" :href="issueUrl(item.jira_issue_key)" target="_blank" rel="noopener noreferrer">{{ item.jira_issue_key }}</a>
        <span v-else>{{ item.jira_issue_key }}</span>
        <span>{{ item.issue_type_name }} · {{ item.local_key || `строка ${item.row_index}` }}</span>
      </li>
    </ul>
    <div v-if="failed.length">
      <h3>Неуспешные строки</h3>
      <ul>
        <li v-for="item in failed" :key="item.id">строка {{ item.row_index }}: {{ item.last_error || 'ошибка' }}</li>
      </ul>
      <v-btn v-if="canEdit" variant="outlined" class="text-none" :loading="rerunning" @click="emit('rerun-failed')">Повторить неуспешные</v-btn>
    </div>
    <v-dialog v-model="confirmOpen" max-width="480" class="workspace-dialog">
      <v-card rounded="xl" class="pa-6">
        <h2>Опубликовать в Jira?</h2>
        <p>Будут созданы или обновлены задачи по плану предпросмотра. Стратегия: {{ strategyLabel }}.</p>
        <v-select v-model="strategy" :items="strategies" item-title="title" item-value="value" label="Стратегия" variant="outlined" />
        <div class="publish-panel__actions">
          <v-btn variant="outlined" class="text-none" @click="confirmOpen = false">Отмена</v-btn>
          <v-btn color="primary" class="text-none" :loading="publishing" @click="confirm">Опубликовать</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import type { PublishPlanItem, PublishStrategy } from '@/types'

const props = defineProps<{
  plan: PublishPlanItem[]
  canEdit: boolean
  canPublish: boolean
  publishing?: boolean
  rerunning?: boolean
  jiraBaseUrl?: string
  sandbox?: string
}>()

const emit = defineEmits<{
  publish: [strategy: PublishStrategy]
  'rerun-failed': []
}>()

const confirmOpen = ref(false)
const strategy = ref<PublishStrategy>('upsert')
const strategies = [
  { title: 'Создать или обновить', value: 'upsert' },
  { title: 'Только создать', value: 'create' },
  { title: 'Только обновить', value: 'update' },
  { title: 'Пропустить существующие', value: 'skip' },
  { title: 'Игнорировать конфликты', value: 'ignore_conflicts' },
]
const strategyLabel = computed(() => strategies.find((item) => item.value === strategy.value)?.title ?? strategy.value)
const created = computed(() => props.plan.filter((item) => item.jira_issue_key))
const failed = computed(() => props.plan.filter((item) => item.status === 'failed' || item.last_error))

const issueUrl = (key: string) => {
  if (!props.jiraBaseUrl || !key) return ''
  return `${props.jiraBaseUrl.replace(/\/$/, '')}/browse/${key}`
}

const confirm = () => {
  confirmOpen.value = false
  emit('publish', strategy.value)
}
</script>

<style scoped>
.publish-panel { margin-top: 20px; padding: 16px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff; }
.publish-panel__head, .publish-panel__actions { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.publish-panel h2, .publish-panel h3 { margin: 0 0 8px; color: #1c1917; }
.publish-panel li { display: flex; gap: 8px; padding: 6px 0; }
.publish-panel a { color: #15803d; }
</style>
