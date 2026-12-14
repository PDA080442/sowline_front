<template>
  <v-dialog
    :model-value="modelValue"
    max-width="520"
    class="workspace-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <v-card rounded="xl" class="deactivate-source-dialog">
      <v-btn
        icon="mdi-close"
        aria-label="Закрыть"
        variant="text"
        size="small"
        class="deactivate-source-dialog__close"
        @click="emit('update:modelValue', false)"
      />

      <v-card-text class="text-center pa-8 pt-10">
        <div class="deactivate-source-dialog__icon-wrap" aria-hidden="true">
          <v-icon icon="mdi-delete-outline" size="28" color="warning" />
        </div>
        <h2 class="deactivate-source-dialog__title">Удалить источник?</h2>
        <p class="deactivate-source-dialog__text">
          Источник
          <strong v-if="sourceName">{{ sourceName }}</strong>
          будет скрыт из списка. Файл и история снимков останутся на сервере, но источник нельзя
          будет выбрать для нового шаблона.
        </p>
      </v-card-text>

      <v-card-actions class="pa-6 pt-0 justify-center ga-3">
        <v-btn variant="outlined" class="text-none" @click="emit('update:modelValue', false)">
          Отмена
        </v-btn>
        <v-btn color="warning" class="text-none" :loading="loading" @click="emit('confirm')">
          Удалить
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean
  sourceName?: string
  loading?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: []
}>()
</script>

<style scoped>
.deactivate-source-dialog {
  position: relative;
}

.deactivate-source-dialog__close {
  position: absolute;
  top: 12px;
  right: 12px;
}

.deactivate-source-dialog__icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  margin-bottom: 16px;
  border-radius: 50%;
  background: #fef3c7;
}

.deactivate-source-dialog__title {
  margin-bottom: 8px;
  font-size: 1.25rem;
  color: #1c1917;
}

.deactivate-source-dialog__text {
  margin: 0;
  color: #78716c;
  line-height: 1.5;
}
</style>
