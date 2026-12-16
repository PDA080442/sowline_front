<template>
  <div class="table-scroll">
    <v-table class="sources-table" :aria-label="label">
      <thead>
        <tr>
          <th scope="col">Название</th>
          <th scope="col">Состав</th>
          <th scope="col">Статус</th>
          <th scope="col">Обновлён</th>
          <th v-if="canManage" scope="col" class="text-right">Действия</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="item in rows"
          :key="item.id"
          tabindex="0"
          class="sources-table__row"
          :aria-label="`Открыть источник ${item.name}`"
          @click="emit('open', item)"
          @keydown.enter="emit('open', item)"
          @keydown.space.prevent="emit('open', item)"
        >
          <td>
            <div class="sources-table__name">{{ item.name }}</div>
            <div class="sources-table__meta">{{ item.meta }}</div>
            <div v-if="item.presetName" class="sources-table__meta">
              Пресет: {{ item.presetName }}
            </div>
            <div v-if="item.warningCount" class="sources-table__warn">
              Предупреждения: {{ item.warningCount }}
            </div>
            <div v-if="item.errorMessage" class="sources-table__error" :title="backendMessageTooltip(item.errorMessage)">{{ localizeBackendMessage(item.errorMessage) }}</div>
          </td>
          <td>{{ sheetCountLabel(item.sheetCount) }}</td>
          <td>
            <SourceStatusBadge :status="item.status" />
          </td>
          <td class="sources-table__date">{{ formatSourceDateTime(item.updatedAt) }}</td>
          <td v-if="canManage" class="text-right" @click.stop>
            <v-menu>
              <template #activator="{ props: menuProps }">
                <v-btn
                  v-bind="menuProps"
                  icon="mdi-dots-horizontal"
                  variant="text"
                  size="small"
                  :aria-label="`Действия для ${item.name}`"
                />
              </template>
              <v-list density="compact" min-width="200" role="menu">
                <v-list-item
                  title="Открыть"
                  prepend-icon="mdi-open-in-new"
                  role="menuitem"
                  @click="emit('open', item)"
                />
                <v-list-item
                  :title="item.kind === 'files' ? 'Разобрать снова' : 'Обновить'"
                  prepend-icon="mdi-refresh"
                  role="menuitem"
                  :disabled="
                    actionLoading[`${item.kind}-${item.id}`] || isSourceInProgress(item.status)
                  "
                  @click="emit('refresh', item)"
                />
                <v-list-item
                  title="Удалить"
                  prepend-icon="mdi-delete-outline"
                  role="menuitem"
                  @click="emit('deactivate', item)"
                />
              </v-list>
            </v-menu>
          </td>
        </tr>
      </tbody>
    </v-table>
  </div>
</template>

<script setup lang="ts">
import SourceStatusBadge from '@/components/sources/SourceStatusBadge.vue'
import { backendMessageTooltip, localizeBackendMessage } from '@/models/messages'
import { sheetCountLabel } from '@/models/russian'
import { formatSourceDateTime, isSourceInProgress, type SourceTableRow } from '@/models/sources'

defineProps<{
  rows: SourceTableRow[]
  canManage: boolean
  actionLoading: Record<string, boolean>
  label: string
}>()

const emit = defineEmits<{
  open: [row: SourceTableRow]
  refresh: [row: SourceTableRow]
  deactivate: [row: SourceTableRow]
}>()
</script>

<style scoped>
.sources-table__row {
  cursor: pointer;
}

.sources-table__row:focus-visible {
  outline: 2px solid #16a34a;
  outline-offset: -2px;
}

.sources-table__name {
  font-weight: 600;
  color: #1c1917;
}

.sources-table__meta,
.sources-table__date {
  color: #78716c;
  font-size: 0.8125rem;
}

.sources-table__warn {
  margin-top: 4px;
  color: #b45309;
  font-size: 0.8125rem;
}

.sources-table__error {
  margin-top: 4px;
  color: #b91c1c;
  font-size: 0.8125rem;
}
</style>
