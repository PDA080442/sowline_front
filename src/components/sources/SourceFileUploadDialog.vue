<template>
  <v-dialog
    :model-value="modelValue"
    max-width="640"
    scrollable
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="source-upload-dialog">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="source-upload-dialog__close"
        @click="handleClose"
      />

      <v-card-text class="pa-8">
        <h2 class="source-upload-dialog__title">Загрузить Excel или CSV</h2>
        <p class="source-upload-dialog__subtitle">
          Файл разбирается в фоне. После загрузки откроется страница со структурой листов и превью.
        </p>

        <v-form class="mt-6" @submit.prevent="handleSubmit">
          <div class="source-upload-dialog__field">
            <label class="source-upload-dialog__label" for="source-file-input">
              Файл <span class="source-upload-dialog__required">*</span>
            </label>
            <v-file-input
              id="source-file-input"
              v-model="form.file"
              accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              variant="outlined"
              hide-details="auto"
              prepend-icon=""
              prepend-inner-icon="mdi-paperclip"
              label="Выберите .xlsx или .csv"
              :error-messages="errors.file"
              :disabled="loading"
            />
          </div>

          <div class="source-upload-dialog__field">
            <label class="source-upload-dialog__label" for="source-file-name">Название</label>
            <v-text-field
              id="source-file-name"
              v-model="form.name"
              variant="outlined"
              hide-details="auto"
              placeholder="Если пусто — возьмём имя файла"
              :disabled="loading"
            />
          </div>

          <div class="source-upload-dialog__field">
            <label class="source-upload-dialog__label" for="source-file-delimiter">
              Разделитель CSV
            </label>
            <v-select
              id="source-file-delimiter"
              v-model="form.delimiter"
              :items="delimiterItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              hide-details="auto"
              clearable
              :disabled="loading"
            />
            <p class="source-upload-dialog__hint">Для Excel поле игнорируется.</p>
          </div>

          <div class="source-upload-dialog__field">
            <label class="source-upload-dialog__label" for="source-file-encoding"
              >Кодировка CSV</label
            >
            <v-select
              id="source-file-encoding"
              v-model="form.encoding"
              :items="encodingItems"
              variant="outlined"
              hide-details="auto"
              clearable
              :error-messages="errors.encoding"
              :disabled="loading"
            />
          </div>

          <div class="source-upload-dialog__field">
            <label class="source-upload-dialog__label" for="source-file-preset">Пресет</label>
            <v-select
              id="source-file-preset"
              v-model="form.presetId"
              :items="presetItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              hide-details="auto"
              clearable
              :disabled="loading"
              placeholder="Без пресета"
            />
          </div>

          <div class="source-upload-dialog__actions">
            <v-btn variant="outlined" class="text-none" :disabled="loading" @click="handleClose">
              Отмена
            </v-btn>
            <v-btn type="submit" color="primary" class="text-none" :loading="loading">
              Загрузить
            </v-btn>
          </div>
        </v-form>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, watch } from 'vue'

import {
  CSV_DELIMITER_OPTIONS,
  SOURCE_ENCODING_OPTIONS,
  emptySourceFileForm,
  validateSourceFileForm,
  type SourceFileFormValues,
} from '@/models/sources'
import type { SourcePresetListItem } from '@/types'

const props = defineProps<{
  modelValue: boolean
  loading?: boolean
  fieldErrors?: Record<string, string>
  presets?: SourcePresetListItem[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [values: SourceFileFormValues]
}>()

const form = reactive(emptySourceFileForm())
const localErrors = reactive<Record<string, string>>({})

const delimiterItems = CSV_DELIMITER_OPTIONS
const encodingItems = [...SOURCE_ENCODING_OPTIONS]

const presetItems = computed(() =>
  (props.presets ?? []).map((preset) => ({ title: preset.name, value: preset.id })),
)

const errors = computed(() => ({ ...localErrors, ...props.fieldErrors }))

const reset = () => {
  Object.assign(form, emptySourceFileForm())
  form.file = null
  for (const key of Object.keys(localErrors)) {
    delete localErrors[key]
  }
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      reset()
    }
  },
)

const handleClose = () => {
  emit('update:modelValue', false)
}

const handleSubmit = () => {
  const file = Array.isArray(form.file) ? (form.file[0] ?? null) : form.file
  const values: SourceFileFormValues = { ...form, file }
  const nextErrors = validateSourceFileForm(values)

  for (const key of Object.keys(localErrors)) {
    delete localErrors[key]
  }

  Object.assign(localErrors, nextErrors)

  if (Object.keys(nextErrors).length > 0) {
    return
  }

  emit('submit', values)
}
</script>

<style scoped>
.source-upload-dialog {
  position: relative;
}

.source-upload-dialog__close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
}

.source-upload-dialog__title {
  margin: 0;
  font-size: 1.25rem;
  color: #1c1917;
}

.source-upload-dialog__subtitle,
.source-upload-dialog__hint {
  margin-top: 8px;
  color: #78716c;
  font-size: 0.875rem;
  line-height: 1.5;
}

.source-upload-dialog__field {
  margin-bottom: 16px;
}

.source-upload-dialog__label {
  display: block;
  margin-bottom: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1c1917;
}

.source-upload-dialog__required {
  color: #b91c1c;
}

.source-upload-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@media (max-width: 600px) {
  .source-upload-dialog__actions {
    flex-direction: column-reverse;
  }

  .source-upload-dialog__actions .v-btn {
    width: 100%;
  }
}
</style>
