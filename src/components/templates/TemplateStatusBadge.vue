<template>
  <v-chip size="small" variant="tonal" :color="getVersionStatusColor(status)">
    {{ getVersionStatusLabel(status) }}
  </v-chip>
</template>

<script setup lang="ts">
import { getVersionStatusColor, getVersionStatusLabel } from '@/models/templates'

defineProps<{ status: string }>()
</script>
