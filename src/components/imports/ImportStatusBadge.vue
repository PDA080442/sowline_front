<template>
  <v-chip size="small" variant="tonal" :color="color">{{ getImportLabel(status) }}</v-chip>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { getImportLabel } from '@/models/imports'

const props = defineProps<{ status: string }>()
const color = computed(() => {
  if (props.status === 'succeeded' || props.status === 'created') return 'success'
  if (props.status === 'failed') return 'error'
  if (props.status === 'partial' || props.status === 'running' || props.status === 'queued') return 'warning'
  return 'grey'
})
</script>
