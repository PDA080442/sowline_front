<template>
  <section class="diff-panel" aria-labelledby="diff-title">
    <div class="diff-panel__head">
      <h2 id="diff-title">Diff и стоимость</h2>
      <v-btn variant="outlined" class="text-none" :loading="loading" @click="emit('load')">Обновить diff</v-btn>
    </div>
    <p v-if="!diff">Оценка появится после готового плана предпросмотра.</p>
    <template v-else>
      <p v-if="highRisk" class="diff-panel__risk" role="status">Большой объём изменений. Проверьте план перед публикацией.</p>
      <ul class="diff-panel__stats">
        <li>Создать: {{ diff.creates }}</li>
        <li>Обновить: {{ diff.updates }}</li>
        <li>Пропустить: {{ diff.skips }}</li>
        <li>Запросы в Jira: {{ diff.estimated_requests }}</li>
        <li>Оценка времени: {{ Math.ceil(diff.estimated_seconds) }} с</li>
      </ul>
      <div class="table-scroll">
        <v-table aria-label="Строки diff">
          <thead>
            <tr>
              <th scope="col">Ключ</th>
              <th scope="col">Действие</th>
              <th scope="col">Issue</th>
              <th scope="col">Связи</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in diff.items" :key="item.plan_item_id">
              <td>{{ item.local_key || '—' }}</td>
              <td>{{ getImportLabel(item.action) }}</td>
              <td>{{ item.jira_issue_key || '—' }}</td>
              <td>{{ item.link_requests }}</td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { getImportLabel } from '@/models/imports'
import type { PublishDiff } from '@/types'

const props = defineProps<{ diff: PublishDiff | null; loading?: boolean }>()
const emit = defineEmits<{ load: [] }>()
const highRisk = computed(() => {
  if (!props.diff) return false
  return props.diff.creates >= 25 || props.diff.updates >= 25 || props.diff.estimated_requests >= 40
})
</script>

<style scoped>
.diff-panel { margin-top: 16px; padding: 16px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff; }
.diff-panel__head { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.diff-panel h2 { margin: 0; color: #1c1917; }
.diff-panel__stats { display: flex; flex-wrap: wrap; gap: 12px; padding: 0; list-style: none; }
.diff-panel__risk { padding: 10px 12px; border-radius: 10px; background: #fff7ed; color: #9a3412; }
</style>
