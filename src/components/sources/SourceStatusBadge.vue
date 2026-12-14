<template>
  <v-chip
    size="small"
    variant="tonal"
    :color="getSourceStatusColor(status)"
    class="source-status-badge"
  >
    <v-progress-circular
      v-if="isSourceInProgress(status)"
      indeterminate
      size="12"
      width="2"
      class="mr-2"
      aria-hidden="true"
    />
    {{ getSourceStatusLabel(status) }}
  </v-chip>
</template>

<script setup lang="ts">
import { getSourceStatusColor, getSourceStatusLabel, isSourceInProgress } from '@/models/sources'

defineProps<{
  status: string
}>()
</script>
