<template>
  <v-btn
    icon
    variant="text"
    class="notification-bell"
    :class="{ 'notification-bell--inline': inline }"
    aria-label="Уведомления"
    to="/notifications"
  >
    <v-badge :model-value="unreadCount > 0" :content="unreadCount" color="primary">
      <v-icon icon="mdi-bell-outline" />
    </v-badge>
  </v-btn>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'

import { useNotifications } from '@/composables/useNotifications'

defineProps<{
  inline?: boolean
}>()

const { unreadCount, startPolling } = useNotifications()

onMounted(startPolling)
</script>

<style scoped>
.notification-bell {
  position: fixed;
  top: 12px;
  right: 16px;
  z-index: 5;
}

.notification-bell--inline {
  position: static;
}
</style>
