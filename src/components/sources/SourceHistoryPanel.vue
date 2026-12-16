<template>
  <section class="source-history" aria-labelledby="source-history-title">
    <div class="source-history__header">
      <h2 id="source-history-title" class="source-history__title">История обновлений</h2>
      <v-btn
        variant="outlined"
        class="text-none"
        size="small"
        prepend-icon="mdi-compare"
        :loading="compareLoading"
        :disabled="snapshots.length < 2"
        @click="emit('compare')"
      >
        Сравнить с предыдущим
      </v-btn>
    </div>

    <p v-if="error" class="source-history__error" role="alert">{{ error }}</p>

    <div v-if="compareResult" class="source-history__compare" aria-live="polite">
      <h3>Сравнение снимков</h3>
      <ul>
        <li>Строки: {{ formatDelta(compareResult.summary.row_count_delta) }}</li>
        <li>Листы: {{ formatDelta(compareResult.summary.sheet_count_delta) }}</li>
        <li>Оценка изменённых ячеек: {{ compareResult.summary.changed_cells_estimate }}</li>
        <li v-if="compareResult.summary.sheets_added.length">
          Новые листы: {{ compareResult.summary.sheets_added.join(', ') }}
        </li>
        <li v-if="compareResult.summary.sheets_removed.length">
          Удалённые листы: {{ compareResult.summary.sheets_removed.join(', ') }}
        </li>
        <li v-if="compareResult.summary.columns_added.length">
          Новые колонки: {{ compareResult.summary.columns_added.join(', ') }}
        </li>
        <li v-if="compareResult.summary.columns_removed.length">
          Удалённые колонки: {{ compareResult.summary.columns_removed.join(', ') }}
        </li>
        <li
          v-if="compareResult.summary.current_truncated || compareResult.summary.previous_truncated"
        >
          Один из снимков обрезан по лимиту хранения. Сравнение неполное.
        </li>
      </ul>
    </div>

    <div v-if="loading" class="source-history__loading" aria-busy="true">
      <v-skeleton-loader type="list-item-two-line" />
      <v-skeleton-loader type="list-item-two-line" />
    </div>

    <template v-else>
      <h3 class="source-history__subtitle">Запуски</h3>
      <p v-if="runs.length === 0" class="source-history__empty">Обновлений ещё не было.</p>
      <div v-else class="table-scroll">
        <v-table density="compact" aria-label="История обновлений источника">
          <thead>
            <tr>
              <th scope="col">Когда</th>
              <th scope="col">Событие</th>
              <th scope="col">Статус</th>
              <th scope="col">Откуда</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in runs" :key="run.id">
              <td>{{ formatSourceDateTime(run.started_at) }}</td>
              <td>{{ getRefreshTriggerLabel(run.trigger) }}</td>
              <td>
                {{ getRefreshRunStatusLabel(run.status) }}
                <div v-if="run.error_message" class="source-history__error" :title="backendMessageTooltip(run.error_message)">
                  {{ localizeBackendMessage(run.error_message) }}
                </div>
              </td>
              <td>{{ run.from_where || '—' }}</td>
            </tr>
          </tbody>
        </v-table>
      </div>

      <h3 class="source-history__subtitle">Снимки</h3>
      <p v-if="snapshots.length === 0" class="source-history__empty">Снимков пока нет.</p>
      <ul v-else class="source-history__snapshots">
        <li v-for="snapshot in snapshots" :key="snapshot.id">
          <span>{{ formatSourceDateTime(snapshot.created_at) }}</span>
          <span>{{ rowCountLabel(snapshot.row_count) }} · {{ sheetCountLabel(snapshot.sheet_count) }}</span>
          <v-chip v-if="snapshot.is_active" size="x-small" color="success" variant="tonal">
            Активный
          </v-chip>
          <v-chip v-if="snapshot.is_truncated" size="x-small" color="warning" variant="tonal">
            Обрезан
          </v-chip>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { backendMessageTooltip, localizeBackendMessage } from '@/models/messages'
import { rowCountLabel, sheetCountLabel } from '@/models/russian'
import {
  formatSourceDateTime,
  getRefreshRunStatusLabel,
  getRefreshTriggerLabel,
} from '@/models/sources'
import type { SnapshotCompareResult, SourceRefreshRun, SourceSnapshotListItem } from '@/types'

defineProps<{
  runs: SourceRefreshRun[]
  snapshots: SourceSnapshotListItem[]
  compareResult: SnapshotCompareResult | null
  loading?: boolean
  compareLoading?: boolean
  error?: string
}>()

const emit = defineEmits<{
  compare: []
}>()

const formatDelta = (value: number) => {
  if (value > 0) {
    return `+${value}`
  }

  return String(value)
}
</script>

<style scoped>
.source-history {
  margin-top: 28px;
}

.source-history__header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-bottom: 12px;
}

.source-history__title,
.source-history__subtitle {
  margin: 0;
  color: #1c1917;
}

.source-history__subtitle {
  margin: 18px 0 8px;
  font-size: 1rem;
}

.source-history__empty,
.source-history__error {
  color: #78716c;
  font-size: 0.875rem;
}

.source-history__error {
  color: #b91c1c;
}

.source-history__compare {
  margin-bottom: 16px;
  padding: 14px 16px;
  border: 1px solid #bbf7d0;
  border-radius: 12px;
  background: #f0fdf4;
}

.source-history__compare h3 {
  margin: 0 0 8px;
  font-size: 0.9375rem;
}

.source-history__compare ul,
.source-history__snapshots {
  margin: 0;
  padding-left: 18px;
  color: #44403c;
}

.source-history__snapshots {
  list-style: none;
  padding: 0;
}

.source-history__snapshots li {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #e7e5e4;
}

@media (max-width: 600px) {
  .source-history__header {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
