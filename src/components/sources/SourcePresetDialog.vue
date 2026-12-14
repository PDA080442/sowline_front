<template>
  <v-dialog
    :model-value="modelValue"
    max-width="720"
    scrollable
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="source-preset-dialog">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="source-preset-dialog__close"
        @click="emit('update:modelValue', false)"
      />

      <v-card-text class="pa-8">
        <h2 class="source-preset-dialog__title">
          Пресеты {{ sourceType === 'file' ? 'файлов' : 'Google Sheets' }}
        </h2>
        <p class="source-preset-dialog__subtitle">
          Пресет запоминает настройки чтения, чтобы применять их к новым источникам.
        </p>

        <PageErrorState v-if="error" class="mt-4" :description="error" @retry="emit('retry')" />

        <div v-else-if="loading" class="mt-4" aria-busy="true">
          <v-skeleton-loader type="list-item" />
          <v-skeleton-loader type="list-item" />
        </div>

        <p v-else-if="presets.length === 0" class="source-preset-dialog__empty">
          Пресетов пока нет.
        </p>

        <ul v-else class="source-preset-dialog__list">
          <li v-for="preset in presets" :key="preset.id">
            <div>
              <strong>{{ preset.name }}</strong>
              <p v-if="preset.description">{{ preset.description }}</p>
              <span>Версия {{ preset.version }}</span>
            </div>
            <v-btn
              v-if="canManage"
              variant="text"
              color="warning"
              class="text-none"
              :aria-label="`Удалить пресет ${preset.name}`"
              @click="emit('deactivate', preset.id)"
            >
              Удалить
            </v-btn>
          </li>
        </ul>

        <v-form v-if="canManage" class="mt-6" @submit.prevent="handleSubmit">
          <h3>Новый пресет</h3>
          <div class="source-preset-dialog__field">
            <label class="source-preset-dialog__label" for="preset-name">Название</label>
            <v-text-field
              id="preset-name"
              v-model="form.name"
              variant="outlined"
              hide-details="auto"
              :error-messages="fieldErrors?.name"
              :disabled="saving"
            />
          </div>
          <div class="source-preset-dialog__field">
            <label class="source-preset-dialog__label" for="preset-description">Описание</label>
            <v-text-field
              id="preset-description"
              v-model="form.description"
              variant="outlined"
              hide-details="auto"
              :disabled="saving"
            />
          </div>
          <div v-if="sourceType === 'file'" class="source-preset-dialog__field">
            <label class="source-preset-dialog__label" for="preset-delimiter">Разделитель</label>
            <v-select
              id="preset-delimiter"
              v-model="form.delimiter"
              :items="CSV_DELIMITER_OPTIONS"
              item-title="title"
              item-value="value"
              variant="outlined"
              hide-details="auto"
              clearable
              :disabled="saving"
            />
          </div>
          <div v-if="sourceType === 'file'" class="source-preset-dialog__field">
            <label class="source-preset-dialog__label" for="preset-encoding">Кодировка</label>
            <v-select
              id="preset-encoding"
              v-model="form.encoding"
              :items="encodingItems"
              variant="outlined"
              hide-details="auto"
              clearable
              :disabled="saving"
            />
          </div>
          <div class="source-preset-dialog__field">
            <label class="source-preset-dialog__label" for="preset-header">Строка заголовка</label>
            <v-text-field
              id="preset-header"
              v-model="form.headerRow"
              variant="outlined"
              hide-details="auto"
              placeholder="0"
              :error-messages="fieldErrors?.header_row || fieldErrors?.settings"
              :disabled="saving"
            />
          </div>
          <div class="source-preset-dialog__actions">
            <v-btn type="submit" color="primary" class="text-none" :loading="saving">
              Сохранить пресет
            </v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { reactive, watch } from 'vue'

import PageErrorState from '@/components/common/PageErrorState.vue'
import {
  CSV_DELIMITER_OPTIONS,
  SOURCE_ENCODING_OPTIONS,
  emptyPresetForm,
  type PresetFormValues,
} from '@/models/sources'
import type { PresetSourceType, SourcePresetListItem } from '@/types'

const props = defineProps<{
  modelValue: boolean
  sourceType: PresetSourceType
  presets: SourcePresetListItem[]
  loading?: boolean
  saving?: boolean
  error?: string
  fieldErrors?: Record<string, string>
  canManage: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [values: PresetFormValues]
  deactivate: [presetId: string]
  retry: []
}>()

const form = reactive(emptyPresetForm())
const encodingItems = [...SOURCE_ENCODING_OPTIONS]

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      Object.assign(form, emptyPresetForm())
    }
  },
)

const handleSubmit = () => {
  emit('submit', { ...form })
}
</script>

<style scoped>
.source-preset-dialog {
  position: relative;
}

.source-preset-dialog__close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
}

.source-preset-dialog__title {
  margin: 0;
  font-size: 1.25rem;
  color: #1c1917;
}

.source-preset-dialog__subtitle,
.source-preset-dialog__empty {
  margin-top: 8px;
  color: #78716c;
  line-height: 1.5;
}

.source-preset-dialog__list {
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}

.source-preset-dialog__list li {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #e7e5e4;
}

.source-preset-dialog__list p,
.source-preset-dialog__list span {
  margin: 2px 0 0;
  color: #78716c;
  font-size: 0.8125rem;
}

.source-preset-dialog h3 {
  margin: 0 0 12px;
  font-size: 1rem;
  color: #1c1917;
}

.source-preset-dialog__field {
  margin-bottom: 14px;
}

.source-preset-dialog__label {
  display: block;
  margin-bottom: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1c1917;
}

.source-preset-dialog__actions {
  display: flex;
  justify-content: flex-end;
}
</style>
