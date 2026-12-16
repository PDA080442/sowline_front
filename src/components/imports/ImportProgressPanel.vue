<template>
  <section class="progress-panel" aria-labelledby="progress-title" aria-live="polite">
    <div class="progress-panel__head">
      <h2 id="progress-title">Прогресс</h2>
      <v-btn v-if="canEdit && progress?.cancellable" color="warning" variant="outlined" class="text-none" @click="confirmOpen = true">Отменить</v-btn>
      <span v-else-if="active" class="progress-panel__note">После старта отмена недоступна.</span>
    </div>
    <v-progress-linear :model-value="percent" :color="jobStatus === 'failed' ? 'error' : 'primary'" height="10" rounded aria-label="Процент выполнения" />
    <p>{{ progress?.progress_current ?? jobCurrent }} из {{ progress?.progress_total ?? jobTotal }} · {{ percent }}%</p>
    <ol class="progress-panel__stages">
      <li v-for="stage in JOB_STAGES" :key="stage" :class="{ 'progress-panel__stage--current': stage === currentStage }">
        {{ getStageLabel(stage) }}
      </li>
    </ol>
    <div v-for="group in groups" :key="group.code" class="progress-panel__group">
      <h3>{{ group.code }} ({{ group.items.length }})</h3>
      <ul>
        <li v-for="item in group.items" :key="item.id">строка {{ item.row_index ?? '—' }}, {{ item.field || 'без поля' }}: {{ item.message }}</li>
      </ul>
    </div>
    <v-dialog v-model="confirmOpen" max-width="440" class="workspace-dialog">
      <v-card rounded="xl" class="pa-6">
        <h2>Отменить прогон?</h2>
        <p>Отмена возможна, пока задача ещё в очереди.</p>
        <div class="progress-panel__actions">
          <v-btn variant="outlined" class="text-none" @click="confirmOpen = false">Назад</v-btn>
          <v-btn color="warning" class="text-none" :loading="cancelling" @click="cancel">Отменить</v-btn>
        </div>
      </v-card>
    </v-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { JOB_STAGES, displayProgressPercent, getStageLabel, groupErrorsByCode, isJobActive } from '@/models/imports'
import type { ImportJobProgress, ImportValidationError } from '@/types'

const props = defineProps<{
  progress: ImportJobProgress | null
  fallbackErrors: ImportValidationError[]
  currentStage: string
  jobCurrent: number
  jobTotal: number
  jobStatus: string
  canEdit: boolean
  cancelling?: boolean
}>()

const emit = defineEmits<{ cancel: [] }>()
const confirmOpen = ref(false)
const active = computed(() => isJobActive(props.jobStatus))
const percent = computed(() =>
  displayProgressPercent(
    props.jobStatus,
    props.progress?.progress_current ?? props.jobCurrent,
    props.progress?.progress_total ?? props.jobTotal,
    props.progress?.percent ?? 0,
  ),
)
const groups = computed(() => groupErrorsByCode(props.progress?.errors?.length ? props.progress.errors : props.fallbackErrors))

const cancel = () => {
  confirmOpen.value = false
  emit('cancel')
}
</script>

<style scoped>
.progress-panel { margin-top: 16px; padding: 16px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff; }
.progress-panel__head, .progress-panel__actions { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.progress-panel h2, .progress-panel h3 { margin: 0; color: #1c1917; }
.progress-panel__stages { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; padding: 0; list-style: none; }
.progress-panel__stages li { padding: 4px 8px; border-radius: 999px; background: #f5f5f4; color: #78716c; font-size: 0.8125rem; }
.progress-panel__stage--current { background: #dcfce7 !important; color: #166534 !important; }
.progress-panel__note { color: #78716c; }
</style>
