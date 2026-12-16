<template>
  <AppEmptyState
    v-if="jobs.length === 0"
    :title="emptyTitle"
    :description="emptyDescription"
    icon="mdi-timer-sand"
  />
  <div v-else class="table-scroll">
    <v-table :aria-label="emptyTitle">
      <thead>
        <tr>
          <th scope="col">Задача</th>
          <th scope="col">Тип</th>
          <th scope="col">Статус</th>
          <th scope="col">Этап</th>
          <th scope="col">Когда</th>
          <th scope="col">Ошибка</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="job in jobs" :key="job.job_id">
          <td>
            <RouterLink :to="`/workspace/imports/${job.job_id}`">{{ job.job_id.slice(0, 8) }}</RouterLink>
          </td>
          <td>{{ getImportLabel(job.kind) }}</td>
          <td>{{ getImportLabel(job.status) }}</td>
          <td>{{ getImportLabel(job.stage) }}</td>
          <td>{{ formatSourceDateTime(job.started_at || job.created_at) }}</td>
          <td :title="job.error_message ? backendMessageTooltip(job.error_message) : undefined">{{ job.error_message ? localizeBackendMessage(job.error_message) : '—' }}</td>
        </tr>
      </tbody>
    </v-table>
  </div>
</template>

<script setup lang="ts">
import { RouterLink } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import { getImportLabel } from '@/models/imports'
import { backendMessageTooltip, localizeBackendMessage } from '@/models/messages'
import { formatSourceDateTime } from '@/models/sources'
import type { QueueJob } from '@/types'

defineProps<{
  jobs: QueueJob[]
  emptyTitle: string
  emptyDescription: string
}>()
</script>
