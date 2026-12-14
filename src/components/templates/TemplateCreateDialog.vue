<template>
  <v-dialog
    :model-value="modelValue"
    max-width="640"
    scrollable
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="template-create">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="template-create__close"
        @click="emit('update:modelValue', false)"
      />
      <v-card-text class="pa-8">
        <h2 class="template-create__title">Новый шаблон</h2>
        <p class="template-create__subtitle">
          Черновик создаётся сразу. Правила маппинга добавляются на следующем экране.
        </p>
        <v-form class="mt-4" @submit.prevent="submit">
          <v-text-field
            v-model="name"
            label="Название"
            variant="outlined"
            hide-details="auto"
            :error-messages="errors.name"
            class="mb-4"
          />
          <v-textarea
            v-model="description"
            label="Описание"
            variant="outlined"
            rows="2"
            hide-details
            class="mb-4"
          />
          <v-select
            v-model="connectionId"
            label="Подключение Jira"
            :items="connections"
            item-title="name"
            item-value="id"
            variant="outlined"
            hide-details="auto"
            :error-messages="errors.jira_connection_id"
            class="mb-4"
          />
          <v-select
            v-model="sourceKey"
            label="Источник"
            :items="sourceItems"
            item-title="title"
            item-value="value"
            variant="outlined"
            hide-details
            clearable
            class="mb-4"
          />
          <div class="template-create__actions">
            <v-btn variant="outlined" class="text-none" @click="emit('update:modelValue', false)"
              >Отмена</v-btn
            >
            <v-btn type="submit" color="primary" class="text-none" :loading="loading"
              >Создать черновик</v-btn
            >
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { GoogleSheetSourceListItem, JiraConnection, SourceFileListItem } from '@/types'

const props = defineProps<{
  modelValue: boolean
  loading?: boolean
  fieldErrors?: Record<string, string>
  connections: JiraConnection[]
  files: SourceFileListItem[]
  googleSources: GoogleSheetSourceListItem[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [
    value: {
      name: string
      description: string
      jira_connection_id: string
      source_type: '' | 'file' | 'google'
      source_id: string | null
    },
  ]
}>()

const name = ref('')
const description = ref('')
const connectionId = ref('')
const sourceKey = ref('')
const localErrors = ref<Record<string, string>>({})

const sourceItems = computed(() => [
  { title: 'Без источника', value: '' },
  ...props.files.map((file) => ({ title: `Файл: ${file.name}`, value: `file:${file.id}` })),
  ...props.googleSources.map((sheet) => ({
    title: `Google: ${sheet.name}`,
    value: `google:${sheet.id}`,
  })),
])

const errors = computed(() => ({ ...localErrors.value, ...props.fieldErrors }))

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    name.value = ''
    description.value = ''
    connectionId.value = props.connections[0]?.id ?? ''
    sourceKey.value = ''
    localErrors.value = {}
  },
)

const submit = () => {
  const next: Record<string, string> = {}
  if (!name.value.trim()) next.name = 'Укажите название'
  if (!connectionId.value) next.jira_connection_id = 'Выберите подключение Jira'
  localErrors.value = next
  if (Object.keys(next).length) return
  const [sourceType, sourceId] = sourceKey.value.split(':')
  emit('submit', {
    name: name.value.trim(),
    description: description.value.trim(),
    jira_connection_id: connectionId.value,
    source_type: sourceType === 'file' || sourceType === 'google' ? sourceType : '',
    source_id: sourceId || null,
  })
}
</script>

<style scoped>
.template-create {
  position: relative;
}
.template-create__close {
  position: absolute;
  top: 12px;
  right: 12px;
}
.template-create__title {
  margin: 0;
  color: #1c1917;
}
.template-create__subtitle {
  margin-top: 8px;
  color: #78716c;
}
.template-create__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
@media (max-width: 600px) {
  .template-create__actions {
    flex-direction: column-reverse;
  }
  .template-create__actions .v-btn {
    width: 100%;
  }
}
</style>
