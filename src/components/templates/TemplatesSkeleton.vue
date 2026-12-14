<template>
  <div class="templates-skeleton" aria-busy="true" aria-label="Загрузка шаблонов">
    <div v-for="index in 3" :key="index" class="templates-skeleton__row">
      <v-skeleton-loader type="text" width="40%" />
      <v-skeleton-loader type="chip" width="72" />
      <v-skeleton-loader type="text" width="24%" />
    </div>
  </div>
</template>

<style scoped>
.templates-skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.templates-skeleton__row {
  display: grid;
  grid-template-columns: 2fr auto 1fr;
  gap: 16px;
  align-items: center;
  padding: 16px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
}

@media (max-width: 600px) {
  .templates-skeleton__row {
    grid-template-columns: 1fr;
  }
}
</style>
