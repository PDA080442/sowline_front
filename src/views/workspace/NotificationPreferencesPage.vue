<template>
  <AppLayout>
    <div class="prefs-page">
      <v-btn variant="text" class="text-none" prepend-icon="mdi-arrow-left" to="/notifications">К уведомлениям</v-btn>
      <h1>Настройки уведомлений</h1>
      <p>Почта и колокольчик можно выключить целиком или по типу события.</p>
      <PageErrorState v-if="error && !preferences" :description="error" @retry="loadPreferences" />
      <template v-else-if="preferences">
        <v-checkbox v-model="preferences.email_enabled" label="Письма на email" hide-details />
        <v-checkbox v-model="preferences.in_app_enabled" label="Сообщения в приложении" hide-details />
        <div class="table-scroll">
          <v-table aria-label="Типы уведомлений">
            <thead>
              <tr>
                <th scope="col">Событие</th>
                <th scope="col">Email</th>
                <th scope="col">В приложении</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="kind in NOTIFICATION_KINDS" :key="kind">
                <td>{{ getNotificationKindLabel(kind) }}</td>
                <td>
                  <v-checkbox
                    :model-value="channel(kind).email"
                    hide-details
                    density="compact"
                    :aria-label="`Email для ${getNotificationKindLabel(kind)}`"
                    @update:model-value="channel(kind).email = Boolean($event)"
                  />
                </td>
                <td>
                  <v-checkbox
                    :model-value="channel(kind).in_app"
                    hide-details
                    density="compact"
                    :aria-label="`В приложении для ${getNotificationKindLabel(kind)}`"
                    @update:model-value="channel(kind).in_app = Boolean($event)"
                  />
                </td>
              </tr>
            </tbody>
          </v-table>
        </div>
        <v-btn color="primary" class="text-none" :loading="saving" @click="save">Сохранить</v-btn>
      </template>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

import PageErrorState from '@/components/common/PageErrorState.vue'
import { useNotifications } from '@/composables/useNotifications'
import { useAppNotify } from '@/composables/useAppNotify'
import AppLayout from '@/layouts/AppLayout.vue'
import { NOTIFICATION_KINDS, getNotificationKindLabel } from '@/models/notifications'

const { showSuccess, showError } = useAppNotify()
const channel = (kind: string) =>
  preferences.value?.kinds[kind] ?? { email: true, in_app: true }
const { preferences, error, loadPreferences, savePreferences } = useNotifications()
const saving = ref(false)

const save = async () => {
  if (!preferences.value) return
  saving.value = true
  try {
    await savePreferences(preferences.value)
    showSuccess('Настройки сохранены')
  } catch {
    showError('Не удалось сохранить настройки')
  } finally {
    saving.value = false
  }
}

onMounted(loadPreferences)
</script>

<style scoped>
.prefs-page h1 { margin: 8px 0; color: #1c1917; }
.prefs-page p { color: #78716c; }
.prefs-page .v-btn { margin-top: 16px; }
</style>
