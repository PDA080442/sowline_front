<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { RouterView } from 'vue-router'
import { useTheme } from 'vuetify'

import AppToast from '@/components/common/AppToast.vue'
import { useAppNotify } from '@/composables/useAppNotify'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'

const { snackbarState, hideSnackbar } = useAppNotify()
const authStore = useAuthStore()
const themeStore = useThemeStore()
const vuetifyTheme = useTheme()

const syncTheme = () => {
  themeStore.apply()
  vuetifyTheme.global.name.value = themeStore.mode === 'dark' ? 'sowlineDark' : 'sowline'
}

onMounted(() => {
  authStore.ensureProfile()
  syncTheme()
})

watch(() => themeStore.mode, syncTheme)
</script>

<template>
  <v-app>
    <v-main class="pa-0">
      <RouterView />
    </v-main>

    <AppToast />

    <v-snackbar
      v-model="snackbarState.show"
      color="error"
      location="bottom"
      :timeout="6000"
      role="alert"
      aria-live="assertive"
    >
      <div class="d-flex align-center">
        <v-icon icon="mdi-alert-circle" color="white" class="mr-2" />
        {{ snackbarState.message }}
      </div>
      <template #actions>
        <v-btn
          variant="text"
          color="white"
          class="text-none font-weight-bold"
          @click="hideSnackbar"
        >
          ЗАКРЫТЬ
        </v-btn>
      </template>
    </v-snackbar>
  </v-app>
</template>
