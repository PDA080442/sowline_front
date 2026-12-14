<template>
  <section v-if="validation" class="template-validation" aria-live="polite">
    <h2 class="template-validation__title">
      {{ validation.valid ? 'Проверка пройдена' : 'Замечания проверки' }}
    </h2>
    <p class="template-validation__summary">
      Ошибок: {{ validation.error_count }}. Предупреждений: {{ validation.warning_count }}.
      {{
        validation.dry_run_allowed
          ? 'Dry-run не заблокирован.'
          : 'Dry-run заблокирован, пока есть ошибки.'
      }}
    </p>
    <ul v-if="validation.issues.length" class="template-validation__list">
      <li v-for="(issue, index) in validation.issues" :key="`${issue.code}-${index}`">
        <v-chip
          size="x-small"
          :color="issue.severity === 'error' ? 'error' : 'warning'"
          variant="tonal"
        >
          {{ issue.severity }}
        </v-chip>
        <span>{{ issue.message }}</span>
        <span v-if="issue.field" class="template-validation__field">{{ issue.field }}</span>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import type { TemplateValidation } from '@/types'

defineProps<{ validation: TemplateValidation | null }>()
</script>

<style scoped>
.template-validation {
  margin-top: 20px;
  padding: 16px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
  background: #fff;
}

.template-validation__title {
  margin: 0 0 6px;
  font-size: 1rem;
  color: #1c1917;
}

.template-validation__summary {
  margin: 0 0 10px;
  color: #78716c;
}

.template-validation__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.template-validation__list li {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 6px 0;
}

.template-validation__field {
  color: #78716c;
  font-size: 0.8125rem;
}
</style>
