<template>
  <section class="migration" aria-labelledby="template-migration-title">
    <div class="migration__head">
      <h2 id="template-migration-title">Миграция после изменений Jira</h2>
      <v-btn variant="outlined" class="text-none" :loading="loading" @click="emit('load')">Проверить схему</v-btn>
    </div>
    <p v-if="!report">Сравнивает опубликованные правила с текущими метаданными проекта.</p>
    <template v-else>
      <p>
        Совместимость: {{ report.compatibility_status }}.
        {{ report.publish_blocked ? 'Публикация заблокирована, пока изменения не подтверждены.' : 'Публикация не заблокирована.' }}
      </p>
      <ul v-if="report.issues.length">
        <li v-for="(issue, index) in report.issues" :key="`${issue.code}-${index}`">
          <v-chip size="x-small" :color="issue.severity === 'error' ? 'error' : 'warning'" variant="tonal">
            {{ issue.severity }}
          </v-chip>
          {{ issue.message }}
          <span v-if="issue.field"> · {{ issue.field }}</span>
        </li>
      </ul>
      <p v-else>Несовместимостей не найдено.</p>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { MigrationReport } from '@/types'

defineProps<{ report: MigrationReport | null; loading?: boolean }>()
const emit = defineEmits<{ load: [] }>()
</script>

<style scoped>
.migration { margin-top: 24px; padding: 16px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff; }
.migration__head { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.migration h2 { margin: 0; color: #1c1917; }
.migration p, .migration li { color: #44403c; }
@media (max-width: 800px) { .migration__head { flex-direction: column; align-items: stretch; } }
</style>
