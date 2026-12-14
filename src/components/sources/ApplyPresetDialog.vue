<template>
  <v-dialog
    :model-value="modelValue"
    max-width="520"
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="apply-preset-dialog">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="apply-preset-dialog__close"
        @click="emit('update:modelValue', false)"
      />

      <v-card-text class="pa-8">
        <h2 class="apply-preset-dialog__title">Применить пресет</h2>
        <p class="apply-preset-dialog__subtitle">
          Настройки пресета запишутся в источник, после чего запустится повторный разбор или
          обновление снимка.
        </p>

        <v-select
          v-model="presetId"
          class="mt-4"
          label="Пресет"
          :items="items"
          item-title="title"
          item-value="value"
          variant="outlined"
          hide-details="auto"
          :disabled="loading || items.length === 0"
          :error-messages="items.length === 0 ? 'Нет пресетов этого типа' : undefined"
        />

        <div class="apply-preset-dialog__actions">
          <v-btn
            variant="outlined"
            class="text-none"
            :disabled="loading"
            @click="emit('update:modelValue', false)"
          >
            Отмена
          </v-btn>
          <v-btn
            color="primary"
            class="text-none"
            :loading="loading"
            :disabled="!presetId"
            @click="emit('confirm', presetId)"
          >
            Применить
          </v-btn>
        </div>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { SourcePresetListItem } from '@/types'

const props = defineProps<{
  modelValue: boolean
  loading?: boolean
  presets: SourcePresetListItem[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [presetId: string]
}>()

const presetId = ref('')

const items = computed(() =>
  props.presets.map((preset) => ({ title: preset.name, value: preset.id })),
)

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      presetId.value = props.presets[0]?.id ?? ''
    }
  },
)
</script>

<style scoped>
.apply-preset-dialog {
  position: relative;
}

.apply-preset-dialog__close {
  position: absolute;
  top: 12px;
  right: 12px;
}

.apply-preset-dialog__title {
  margin: 0;
  font-size: 1.25rem;
  color: #1c1917;
}

.apply-preset-dialog__subtitle {
  margin-top: 8px;
  color: #78716c;
  line-height: 1.5;
}

.apply-preset-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 20px;
}
</style>
