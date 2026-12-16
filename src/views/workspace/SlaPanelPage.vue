<template>
  <AppLayout>
    <div class="sla-page">
      <div class="sla-page__header">
        <div>
          <h1>SLA импортов</h1>
          <p>Успешность предпросмотров и публикаций, частые ошибки и застрявшие задачи.</p>
        </div>
        <form class="sla-page__window" @submit.prevent="reload">
          <v-text-field
            v-model.number="windowDays"
            type="number"
            label="Окно, дни"
            min="1"
            max="90"
            variant="outlined"
            density="comfortable"
            hide-details
          />
          <v-btn type="submit" color="primary" class="text-none">Показать</v-btn>
        </form>
      </div>
      <ImportsSkeleton v-if="loading && !report" />
      <PageErrorState v-else-if="error && !report" :description="error" @retry="reload" />
      <template v-else-if="report && queues">
        <section class="sla-page__buckets">
          <article v-for="bucket in buckets" :key="bucket.title">
            <h2>{{ bucket.title }}</h2>
            <p>{{ bucket.stats.count }} запусков · успех {{ formatSuccessRate(bucket.stats.success_rate) }}</p>
            <p>
              Готово {{ bucket.stats.succeeded }}, частично {{ bucket.stats.partial }}, ошибки
              {{ bucket.stats.failed }}
            </p>
            <p>Среднее время {{ formatDuration(bucket.stats.avg_duration_seconds) }}</p>
          </article>
        </section>

        <h2>Частые ошибки</h2>
        <AppEmptyState
          v-if="report.top_errors.length === 0"
          title="Ошибок нет"
          description="За выбранное окно сообщения об ошибках не копились."
          icon="mdi-check-circle-outline"
        />
        <div v-else class="table-scroll">
          <v-table aria-label="Частые ошибки">
            <thead>
              <tr>
                <th scope="col">Сообщение</th>
                <th scope="col">Раз</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in report.top_errors" :key="item.message">
                <td :title="backendMessageTooltip(item.message)">{{ localizeBackendMessage(item.message) }}</td>
                <td>{{ item.count }}</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <h2>Проблемные шаблоны</h2>
        <AppEmptyState
          v-if="report.problem_templates.length === 0"
          title="Шаблоны в порядке"
          description="Ни один шаблон не дал серию неудачных публикаций."
          icon="mdi-file-document-outline"
        />
        <div v-else class="table-scroll">
          <v-table aria-label="Проблемные шаблоны">
            <thead>
              <tr>
                <th scope="col">Шаблон</th>
                <th scope="col">Ошибок</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in report.problem_templates" :key="item.template_id">
                <td>
                  <RouterLink :to="`/workspace/templates/${item.template_id}`">{{ item.template_name }}</RouterLink>
                </td>
                <td>{{ item.failed }}</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <h2>Очереди</h2>
        <div class="table-scroll">
          <v-table aria-label="Очереди">
            <thead>
              <tr>
                <th scope="col">Очередь</th>
                <th scope="col">Глубина</th>
                <th scope="col">Активные</th>
                <th scope="col">Резерв</th>
                <th scope="col">Воркеры</th>
                <th scope="col">Детали</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="queue in queues.queues" :key="queue.name">
                <td>{{ queue.name }}</td>
                <td>{{ countOrDash(queue.depth) }}</td>
                <td>{{ countOrDash(queue.active) }}</td>
                <td>{{ countOrDash(queue.reserved) }}</td>
                <td>{{ countOrDash(queue.workers) }}</td>
                <td>{{ queue.detail || '—' }}</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <h2>Застрявшие задачи</h2>
        <QueueJobTable
          :jobs="queues.stuck_jobs"
          empty-title="Застрявших задач нет"
          empty-description="Нет прогонов, которые висят дольше 15 минут."
        />
        <h2>Неудачные задачи</h2>
        <QueueJobTable
          :jobs="queues.failed_jobs"
          empty-title="Неудачных задач нет"
          empty-description="В этом срезе нет упавших прогонов."
        />
      </template>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'

import AppEmptyState from '@/components/common/AppEmptyState.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import QueueJobTable from '@/components/ops/QueueJobTable.vue'
import ImportsSkeleton from '@/components/imports/ImportsSkeleton.vue'
import { useOps } from '@/composables/useOps'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { backendMessageTooltip, localizeBackendMessage } from '@/models/messages'
import { SLA_WINDOW_DEFAULT, clampWindowDays, formatDuration, formatSuccessRate } from '@/models/sla'
import { useWorkspaceStore } from '@/stores/workspace'
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const { report, queues, loading, error, load } = useOps()
const windowDays = ref(SLA_WINDOW_DEFAULT)

const buckets = computed(() =>
  report.value
    ? [
        { title: 'Предпросмотр', stats: report.value.dry_run },
        { title: 'Публикация', stats: report.value.publish },
      ]
    : [],
)

const countOrDash = (value: number | null) => (value == null ? '—' : String(value))

const reload = async () => {
  const workspaceId = workspaceStore.currentWorkspaceId
  if (!workspaceId) return
  windowDays.value = clampWindowDays(windowDays.value)
  await load(workspaceId, windowDays.value)
}

onMounted(async () => {
  if (!workspaceStore.currentWorkspaceId) await handleFetchWorkspaces()
  await reload()
})
</script>

<style scoped>
.sla-page h1,
.sla-page h2 {
  margin: 16px 0 8px;
  color: #1c1917;
}
.sla-page p {
  color: #78716c;
}
.sla-page__header,
.sla-page__window,
.sla-page__buckets {
  display: flex;
  gap: 16px;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
}
.sla-page__buckets article {
  flex: 1 1 240px;
  padding: 16px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
  background: #fff;
}
</style>
