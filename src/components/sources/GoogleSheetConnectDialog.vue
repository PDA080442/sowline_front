<template>
  <v-dialog
    :model-value="modelValue"
    max-width="640"
    scrollable
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="google-sheet-dialog">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="google-sheet-dialog__close"
        @click="handleClose"
      />

      <v-card-text class="pa-8">
        <h2 class="google-sheet-dialog__title">Подключить Google Sheets</h2>
        <p class="google-sheet-dialog__subtitle">
          Укажите ссылку на таблицу. Sowline прочитает структуру через сервисный аккаунт и сохранит
          превью.
        </p>

        <v-form class="mt-6" @submit.prevent="handleSubmit">
          <div class="google-sheet-dialog__field">
            <label class="google-sheet-dialog__label" for="google-sheet-url">
              Ссылка или ID <span class="google-sheet-dialog__required">*</span>
            </label>
            <v-text-field
              id="google-sheet-url"
              v-model="form.spreadsheetUrl"
              variant="outlined"
              hide-details="auto"
              placeholder="https://docs.google.com/spreadsheets/d/..."
              :error-messages="errors.spreadsheet_url"
              :disabled="loading"
            />
          </div>

          <div class="google-sheet-dialog__field">
            <label class="google-sheet-dialog__label" for="google-sheet-name">Название</label>
            <v-text-field
              id="google-sheet-name"
              v-model="form.name"
              variant="outlined"
              hide-details="auto"
              :disabled="loading"
            />
          </div>

          <div class="google-sheet-dialog__field">
            <label class="google-sheet-dialog__label" for="google-sheet-tab">Лист</label>
            <v-text-field
              id="google-sheet-tab"
              v-model="form.worksheetTitle"
              variant="outlined"
              hide-details="auto"
              placeholder="Пусто — все листы"
              :disabled="loading"
            />
          </div>

          <div class="google-sheet-dialog__field">
            <label class="google-sheet-dialog__label" for="google-sheet-preset">Пресет</label>
            <v-select
              id="google-sheet-preset"
              v-model="form.presetId"
              :items="presetItems"
              item-title="title"
              item-value="value"
              variant="outlined"
              hide-details="auto"
              clearable
              :disabled="loading"
            />
          </div>

          <div class="google-sheet-dialog__actions">
            <v-btn variant="outlined" class="text-none" :disabled="loading" @click="handleClose">
              Отмена
            </v-btn>
            <v-btn type="submit" color="primary" class="text-none" :loading="loading">
              Подключить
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
  emptyGoogleSheetForm,
  validateGoogleSheetForm,
  type GoogleSheetFormValues,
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
  submit: [values: GoogleSheetFormValues]
}>()

const form = reactive(emptyGoogleSheetForm())
const localErrors = reactive<Record<string, string>>({})

const presetItems = computed(() =>
  (props.presets ?? []).map((preset) => ({ title: preset.name, value: preset.id })),
)

const errors = computed(() => ({ ...localErrors, ...props.fieldErrors }))

watch(
  () => props.modelValue,
  (open) => {
    if (!open) {
      return
    }

    Object.assign(form, emptyGoogleSheetForm())

    for (const key of Object.keys(localErrors)) {
      delete localErrors[key]
    }
  },
)

const handleClose = () => {
  emit('update:modelValue', false)
}

const handleSubmit = () => {
  const nextErrors = validateGoogleSheetForm(form)

  for (const key of Object.keys(localErrors)) {
    delete localErrors[key]
  }

  Object.assign(localErrors, nextErrors)

  if (Object.keys(nextErrors).length > 0) {
    return
  }

  emit('submit', { ...form })
}
</script>

<style scoped>
.google-sheet-dialog {
  position: relative;
}

.google-sheet-dialog__close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
}

.google-sheet-dialog__title {
  margin: 0;
  font-size: 1.25rem;
  color: #1c1917;
}

.google-sheet-dialog__subtitle {
  margin-top: 8px;
  color: #78716c;
  font-size: 0.875rem;
  line-height: 1.5;
}

.google-sheet-dialog__field {
  margin-bottom: 16px;
}

.google-sheet-dialog__label {
  display: block;
  margin-bottom: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1c1917;
}

.google-sheet-dialog__required {
  color: #b91c1c;
}

.google-sheet-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@media (max-width: 600px) {
  .google-sheet-dialog__actions {
    flex-direction: column-reverse;
  }

  .google-sheet-dialog__actions .v-btn {
    width: 100%;
  }
}
</style>
