<template>
  <section class="source-preview" :aria-labelledby="headingId">
    <div class="source-preview__header">
      <h3 :id="headingId" class="source-preview__title">{{ sheet.name || 'Лист' }}</h3>
      <p class="source-preview__meta">
        {{ rowCountLabel(sheet.row_count) }} · {{ columnCountLabel(sheet.column_count) }}
      </p>
    </div>

    <p v-if="columns.length === 0" class="source-preview__empty">В листе нет колонок.</p>

    <div v-else class="table-scroll">
      <v-table density="compact" class="source-preview__table" :aria-label="`Превью ${sheet.name}`">
        <thead>
          <tr>
            <th v-for="column in columns" :key="column.index" scope="col">
              {{ column.name || `Колонка ${column.index + 1}` }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="rows.length === 0">
            <td :colspan="columns.length">Нет строк для превью</td>
          </tr>
          <tr v-for="(row, rowIndex) in rows" :key="rowIndex">
            <td v-for="column in columns" :key="column.index">
              {{ formatCell(row[column.index]) }}
            </td>
          </tr>
        </tbody>
      </v-table>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { columnCountLabel, rowCountLabel } from '@/models/russian'
import type { SourceColumn } from '@/types'

const props = defineProps<{
  sheet: {
    id?: string
    name: string
    row_count: number
    column_count: number
    columns: SourceColumn[] | unknown
    preview_rows: unknown
  }
}>()

const headingId = computed(() => `sheet-preview-${props.sheet.id || props.sheet.name}`)

const columns = computed<SourceColumn[]>(() => {
  if (!Array.isArray(props.sheet.columns)) {
    return []
  }

  return props.sheet.columns.map((column, index) => {
    if (column && typeof column === 'object' && 'name' in column) {
      const record = column as SourceColumn
      return { index: record.index ?? index, name: String(record.name ?? '') }
    }

    return { index, name: String(column ?? '') }
  })
})

const rows = computed<unknown[][]>(() => {
  if (!Array.isArray(props.sheet.preview_rows)) {
    return []
  }

  return props.sheet.preview_rows.filter((row) => Array.isArray(row)) as unknown[][]
})

const formatCell = (value: unknown) => {
  if (value === null || value === undefined || value === '') {
    return '—'
  }

  return String(value)
}
</script>

<style scoped>
.source-preview {
  margin-bottom: 16px;
  padding: 16px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
  background: #fff;
}

.source-preview__header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: baseline;
  margin-bottom: 12px;
}

.source-preview__title {
  margin: 0;
  font-size: 1rem;
  color: #1c1917;
}

.source-preview__meta,
.source-preview__empty {
  margin: 0;
  color: #78716c;
  font-size: 0.8125rem;
}

@media (max-width: 600px) {
  .source-preview__header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
