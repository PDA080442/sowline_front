<template>
  <section v-if="items.length" class="source-warnings" aria-label="Предупреждения разбора">
    <h2 class="source-warnings__title">Предупреждения</h2>
    <ul class="source-warnings__list">
      <li v-for="(warning, index) in items" :key="`${warning.code}-${index}`">
        <v-icon icon="mdi-alert-outline" size="18" color="warning" aria-hidden="true" />
        <span>{{ getWarningText(warning) }}</span>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { getWarningText, normalizeWarnings } from '@/models/sources'
import type { SourceParseWarning } from '@/types'

const props = defineProps<{
  warnings: SourceParseWarning[] | unknown
}>()

const items = computed(() => normalizeWarnings(props.warnings))
</script>

<style scoped>
.source-warnings {
  margin-bottom: 20px;
  padding: 14px 16px;
  border: 1px solid #fde68a;
  border-radius: 12px;
  background: #fffbeb;
}

.source-warnings__title {
  margin: 0 0 8px;
  font-size: 0.875rem;
  font-weight: 700;
  color: #92400e;
}

.source-warnings__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.source-warnings__list li {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  color: #78350f;
  font-size: 0.875rem;
  line-height: 1.45;
}

.source-warnings__list li + li {
  margin-top: 6px;
}
</style>
