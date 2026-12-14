<template>
  <div aria-busy="true" aria-label="Загрузка прогона">
    <v-skeleton-loader v-for="index in 3" :key="index" type="list-item-two-line" class="mb-2" />
  </div>
</template>
