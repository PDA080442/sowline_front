<template>
  <section class="preview" aria-labelledby="template-preview-title">
    <h2 id="template-preview-title">Preview строки</h2>
    <p>Введите значения колонок. Explain покажет, какое правило сработало и из каких шагов собралось каждое поле.</p>
    <div v-if="columns.length" class="preview__grid">
      <v-text-field
        v-for="column in columns"
        :key="column"
        v-model="values[column]"
        :label="column"
        variant="outlined"
        density="comfortable"
        hide-details
      />
    </div>
    <v-textarea v-else v-model="jsonRow" label="Строка JSON" variant="outlined" rows="4" hide-details />
    <v-btn color="primary" class="text-none mt-3" :loading="loading" @click="run">Показать explain</v-btn>
    <p v-if="result" class="preview__status" aria-live="polite">
      {{ result.matched ? 'Строка подошла под правила.' : 'Ни одно правило не подошло.' }}
    </p>
    <article v-for="rule in result?.rules ?? []" :key="rule.rule_id" class="preview__rule">
      <h3>{{ rule.rule_name }} · {{ rule.issue_type_name || rule.issue_type_id }}</h3>
      <p v-if="rule.parent_key">Родитель: {{ rule.parent_key }}</p>
      <ul>
        <li v-for="field in rule.fields" :key="field.jira_field_key">
          <strong>{{ field.jira_field_name || field.jira_field_key }}:</strong> {{ field.value || '—' }}
          <ol>
            <li v-for="(step, index) in field.steps" :key="index">
              {{ step.op }}: «{{ step.before || '∅' }}» → «{{ step.after || '∅' }}»
            </li>
          </ol>
        </li>
      </ul>
      <p v-for="(issue, index) in rule.errors" :key="index" class="preview__error">{{ issue.message }}</p>
    </article>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'

import type { PreviewRowResult } from '@/types'

const props = defineProps<{
  columns: string[]
  result: PreviewRowResult | null
  loading?: boolean
}>()

const emit = defineEmits<{
  preview: [row: Record<string, string>]
}>()

const values = reactive<Record<string, string>>({})
const jsonRow = ref('{}')

const run = () => {
  if (props.columns.length === 0) {
    try {
      const parsed = JSON.parse(jsonRow.value) as Record<string, string>
      emit('preview', parsed)
    } catch {
      emit('preview', {})
    }
    return
  }
  const row: Record<string, string> = {}
  for (const column of props.columns) row[column] = values[column] ?? ''
  emit('preview', row)
}
</script>

<style scoped>
.preview { margin-top: 24px; padding: 16px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff; }
.preview h2, .preview h3 { margin: 0 0 8px; color: #1c1917; }
.preview p, .preview li { color: #44403c; }
.preview__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.preview__rule { margin-top: 12px; padding-top: 12px; border-top: 1px solid #f5f5f4; }
.preview__error { color: #b91c1c; }
.preview ol { margin: 4px 0 0; color: #78716c; font-size: 0.8125rem; }
@media (max-width: 800px) { .preview__grid { grid-template-columns: 1fr; } }
</style>
