<template>
  <section class="coverage" aria-labelledby="template-coverage-title">
    <div class="coverage__head">
      <h2 id="template-coverage-title">Покрытие полей</h2>
      <v-btn variant="outlined" class="text-none" :loading="loading" @click="emit('load')">Обновить отчёт</v-btn>
    </div>
    <p v-if="!report">Отчёт показывает, какие обязательные поля закрыты и где шаблон теряет данные.</p>
    <template v-else>
      <p>Строк в проверке: {{ report.row_count }}. Режим: {{ report.mode }}.</p>
      <article v-for="issueType in report.issue_types" :key="issueType.rule_id" class="coverage__card">
        <h3>{{ issueType.name || issueType.issue_type_id }}</h3>
        <p>Подошедших строк: {{ issueType.matched_rows }}</p>
        <ul>
          <li v-for="field in issueType.required_fields" :key="field.key">
            <v-chip size="x-small" :color="field.mapped ? 'success' : 'error'" variant="tonal">
              {{ field.mapped ? 'закрыто' : 'нет маппинга' }}
            </v-chip>
            {{ field.key }} · заполнено {{ field.filled_count }}, пусто {{ field.empty_count }}
          </li>
        </ul>
      </article>
      <div v-if="report.high_risk.length">
        <h3>Риски</h3>
        <ul>
          <li v-for="(risk, index) in report.high_risk" :key="index">{{ risk.message }}</li>
        </ul>
      </div>
      <div v-if="report.unused_mappings.length">
        <h3>Неиспользуемые сопоставления</h3>
        <ul>
          <li v-for="item in report.unused_mappings" :key="`${item.rule_id}-${item.jira_field_key}`">
            {{ item.jira_field_key }}
          </li>
        </ul>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import type { FieldCoverage } from '@/types'

defineProps<{ report: FieldCoverage | null; loading?: boolean }>()
const emit = defineEmits<{ load: [] }>()
</script>

<style scoped>
.coverage { margin-top: 24px; padding: 16px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff; }
.coverage__head { display: flex; justify-content: space-between; gap: 12px; align-items: center; }
.coverage h2, .coverage h3 { margin: 0 0 8px; color: #1c1917; }
.coverage p, .coverage li { color: #44403c; }
.coverage__card { margin-top: 12px; }
@media (max-width: 800px) { .coverage__head { flex-direction: column; align-items: stretch; } }
</style>
