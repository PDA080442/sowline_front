<template>
  <v-dialog
    :model-value="modelValue"
    max-width="560"
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="pa-6 template-copy">
      <h2>Копировать шаблон</h2>
      <p>
        Копия получает те же правила. Другое подключение Jira привяжет черновик к новому проекту.
      </p>
      <v-form @submit.prevent="submit">
        <v-text-field
          v-model="name"
          label="Название копии"
          variant="outlined"
          :error-messages="errors.name"
          class="mb-3"
        />
        <v-select
          v-model="connectionId"
          label="Подключение Jira"
          :items="connections"
          item-title="name"
          item-value="id"
          variant="outlined"
          clearable
          hint="Пусто — оставить текущий проект"
          persistent-hint
          class="mb-4"
        />
        <div class="template-copy__actions">
          <v-btn variant="outlined" class="text-none" @click="emit('update:modelValue', false)"
            >Отмена</v-btn
          >
          <v-btn type="submit" color="primary" class="text-none" :loading="loading"
            >Копировать</v-btn
          >
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import type { JiraConnection } from '@/types'

const props = defineProps<{
  modelValue: boolean
  loading?: boolean
  sourceName?: string
  connections: JiraConnection[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [value: { name: string; jira_connection_id?: string }]
}>()

const name = ref('')
const connectionId = ref<string | null>(null)
const errors = ref<Record<string, string>>({})

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    name.value = props.sourceName ? `${props.sourceName} (копия)` : ''
    connectionId.value = null
    errors.value = {}
  },
)

const submit = () => {
  if (!name.value.trim()) {
    errors.value = { name: 'Укажите название' }
    return
  }
  emit('submit', {
    name: name.value.trim(),
    jira_connection_id: connectionId.value || undefined,
  })
}
</script>

<style scoped>
.template-copy h2 {
  margin: 0 0 8px;
  color: #1c1917;
}
.template-copy p {
  color: #78716c;
}
.template-copy__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
