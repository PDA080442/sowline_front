<template>
  <AppLayout>
    <div class="import-job">
      <v-btn variant="text" class="text-none" prepend-icon="mdi-arrow-left" to="/workspace/imports">К прогонам</v-btn>
      <ImportsSkeleton v-if="detailLoading && !job" />
      <PageErrorState v-else-if="detailError" :description="detailError" @retry="load" />
      <template v-else-if="job">
        <div class="import-job__header">
          <div>
            <h1>{{ getImportLabel(job.kind) }}</h1>
            <p>{{ describeJobStage(job.status, job.stage, job.kind) }} · {{ formatSourceDateTime(job.created_at) }}</p>
            <p v-if="job.source_job_id">
              Повтор запуска
              <router-link :to="`/workspace/imports/${job.source_job_id}`">исходного прогона</router-link>
            </p>
          </div>
          <div class="import-job__actions">
            <ImportStatusBadge :status="job.status" />
            <v-btn v-if="job.template_id" variant="outlined" class="text-none" :to="`/workspace/templates/${job.template_id}`">Исправить шаблон</v-btn>
            <v-btn v-if="canEdit" color="primary" class="text-none" :loading="restarting" @click="restart">Перезапустить dry-run</v-btn>
          </div>
        </div>
        <p v-if="job.error_message" class="import-job__error" role="alert" :title="backendMessageTooltip(job.error_message)">{{ localizeBackendMessage(job.error_message) }}</p>
        <ImportProgressPanel
          :progress="progress"
          :fallback-errors="errors"
          :current-stage="job.stage"
          :job-current="job.progress_current"
          :job-total="job.progress_total"
          :job-status="job.status"
          :can-edit="canEdit"
          :cancelling="cancelling"
          @cancel="cancel"
        />
        <ImportDiffPanel :diff="diff" :loading="diffLoading" @load="loadDiff" />
        <ImportPublishPanel
          :plan="plan"
          :can-edit="canEdit"
          :can-publish="job.kind === 'dry_run' && !isJobActive(job.status)"
          :publishing="publishing"
          :rerunning="rerunning"
          :jira-base-url="jiraBaseUrl"
          :sandbox="job.sandbox_project_key"
          @publish="publish"
          @rerun-failed="rerunFailed"
        />
        <section v-if="duplicates" aria-labelledby="duplicates-title">
          <h2 id="duplicates-title">Возможные дубли</h2>
          <p v-if="duplicates.duplicate_count === 0">Похожих задач в Jira не найдено.</p>
          <ul v-else>
            <li v-for="item in duplicates.items" :key="item.plan_item_id">
              {{ item.summary || item.local_key }}:
              {{ item.matches.map((match) => match.key).join(', ') }}
            </li>
          </ul>
        </section>

        <section aria-labelledby="plan-title">
          <h2 id="plan-title">Будущий backlog</h2>
          <div v-if="canEdit && failedIds.length" class="import-job__actions">
            <v-btn variant="outlined" class="text-none" :disabled="selectedIds.length === 0" :loading="rerunning" @click="rerunSelected">
              Повторить выбранные ({{ selectedIds.length }})
            </v-btn>
          </div>
          <p v-if="planTree.length === 0">План появится, когда предпросмотр закончит разбор строк.</p>
          <ul v-else class="import-job__tree">
            <li v-for="node in flatPlan" :key="node.id" :style="{ paddingLeft: `${node.depth * 20}px` }">
              <v-checkbox
                v-if="canEdit && (node.status === 'failed' || node.last_error)"
                :model-value="selectedIds.includes(node.id)"
                density="compact"
                hide-details
                :aria-label="`Выбрать строку ${node.row_index}`"
                @update:model-value="toggleSelected(node.id)"
              />
              <ImportStatusBadge :status="node.action" />
              <strong>{{ node.issue_type_name || 'Задача' }}</strong>
              <span>{{ node.local_key || `строка ${node.row_index}` }}</span>
              <span v-if="node.parent_key" class="import-job__muted">родитель {{ node.parent_key }}</span>
            </li>
          </ul>
        </section>

        <section aria-labelledby="errors-title">
          <div class="import-job__header">
            <h2 id="errors-title">Ошибки и предупреждения</h2>
            <v-btn-toggle v-model="severity" mandatory density="compact" divided>
              <v-btn value="" class="text-none">Все</v-btn>
              <v-btn value="error" class="text-none">Ошибки</v-btn>
              <v-btn value="warning" class="text-none">Предупреждения</v-btn>
            </v-btn-toggle>
          </div>
          <p v-if="visibleErrors.length === 0">Замечаний с этим фильтром нет.</p>
          <div v-else class="table-scroll">
            <v-table aria-label="Ошибки предпросмотра">
              <thead>
                <tr>
                  <th scope="col">Строка</th>
                  <th scope="col">Поле</th>
                  <th scope="col">Сообщение</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in visibleErrors" :key="item.id">
                  <td>{{ item.row_index ?? '—' }}</td>
                  <td>{{ item.field || item.code }}</td>
                  <td :title="backendMessageTooltip(item.message)">{{ localizeBackendMessage(item.message) }}</td>
                </tr>
              </tbody>
            </v-table>
          </div>
        </section>

        <DiscussionPanel :comments="discussion" :can-edit="canEdit" :error="discussionError" @send="sendDiscussion" />
        <section aria-labelledby="rows-title">
          <h2 id="rows-title">Строки источника</h2>
          <p v-if="rows.length === 0">{{ sourceRowsEmptyMessage(job.status, plan.length) }}</p>
          <div v-else class="table-scroll">
            <v-table aria-label="Строки предпросмотра">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Тип</th>
                  <th scope="col">Ключ</th>
                  <th scope="col">Совпала</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in rows" :key="row.id">
                  <td>{{ row.row_index }}</td>
                  <td>{{ row.issue_type_name || '—' }}</td>
                  <td>{{ row.local_key || '—' }}</td>
                  <td>{{ row.matched ? 'Да' : 'Нет' }}</td>
                </tr>
              </tbody>
            </v-table>
          </div>
        </section>
      </template>
    </div>
  </AppLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import DiscussionPanel from '@/components/common/DiscussionPanel.vue'
import PageErrorState from '@/components/common/PageErrorState.vue'
import ImportDiffPanel from '@/components/imports/ImportDiffPanel.vue'
import ImportProgressPanel from '@/components/imports/ImportProgressPanel.vue'
import ImportPublishPanel from '@/components/imports/ImportPublishPanel.vue'
import ImportStatusBadge from '@/components/imports/ImportStatusBadge.vue'
import ImportsSkeleton from '@/components/imports/ImportsSkeleton.vue'
import { useJiraApi, useTemplatesApi } from '@/composables/Requests'
import { useDiscussion } from '@/composables/useCollaboration'
import { useImports } from '@/composables/useImports'
import { useWorkspace } from '@/composables/useWorkspace'
import AppLayout from '@/layouts/AppLayout.vue'
import { IMPORT_POLL_MS, buildPlanTree, describeJobStage, filterErrors, flattenPlan, getImportLabel, isJobActive, sourceRowsEmptyMessage } from '@/models/imports'
import { backendMessageTooltip, localizeBackendMessage } from '@/models/messages'
import { formatSourceDateTime } from '@/models/sources'
import { useWorkspaceStore } from '@/stores/workspace'
import type { PublishStrategy } from '@/types'

const route = useRoute()
const router = useRouter()
const workspaceStore = useWorkspaceStore()
const { handleFetchWorkspaces } = useWorkspace()
const jiraApi = useJiraApi()
const templatesApi = useTemplatesApi()
const { job, rows, plan, errors, progress, detailLoading, detailError, handleFetchJob, handleCreateDryRun, handlePublish, handleRerun, handleFetchProgress, handleCancel, handleFetchDiff, diff, duplicates, handleFetchDuplicates } = useImports()
const severity = ref('')
const restarting = ref(false)
const publishing = ref(false)
const rerunning = ref(false)
const selectedIds = ref<string[]>([])
const jiraBaseUrl = ref('')
const cancelling = ref(false)
const diffLoading = ref(false)
const jobId = computed(() => String(route.params.jobId ?? ''))
const { comments: discussion, error: discussionError, load: loadDiscussion, add: addDiscussion } = useDiscussion('import_job', () => jobId.value)
const canEdit = computed(() => workspaceStore.canManageSources)
const planTree = computed(() => buildPlanTree(plan.value))
const flatPlan = computed(() => flattenPlan(planTree.value))
const visibleErrors = computed(() => filterErrors(errors.value, severity.value))
const failedIds = computed(() => plan.value.filter((item) => item.status === 'failed' || item.last_error).map((item) => item.id))
let timer: ReturnType<typeof setInterval> | null = null

const stop = () => {
  if (timer) clearInterval(timer)
  timer = null
}

const load = async () => {
  const loaded = await handleFetchJob(jobId.value)
  await handleFetchProgress(jobId.value)
  await handleFetchDiff(jobId.value)
  await handleFetchDuplicates(jobId.value)
  const workspaceId = workspaceStore.currentWorkspaceId
  if (!loaded || !workspaceId) return
  const template = await templatesApi.getTemplate(workspaceId, loaded.template_id)
  const connections = await jiraApi.listConnections(workspaceId)
  jiraBaseUrl.value = connections.find((item) => item.id === template.jira_connection_id)?.base_url ?? ''
}

watch(() => job.value?.status, (status) => {
  stop()
  if (status && isJobActive(status)) {
    timer = setInterval(() => {
      handleFetchProgress(jobId.value)
      handleFetchJob(jobId.value, true)
    }, IMPORT_POLL_MS)
  }
})

const loadDiff = async () => {
  diffLoading.value = true
  try {
    await handleFetchDiff(jobId.value)
  } finally {
    diffLoading.value = false
  }
}

const cancel = async () => {
  cancelling.value = true
  try {
    await handleCancel(jobId.value)
    await load()
  } finally {
    cancelling.value = false
  }
}

const publish = async (strategy: PublishStrategy, sandboxProjectKey = '', blockDuplicates = false) => {
  publishing.value = true
  try {
    const published = await handlePublish(jobId.value, strategy, sandboxProjectKey, blockDuplicates)
    if (published) router.push(`/workspace/imports/${published.id}`)
  } finally {
    publishing.value = false
  }
}

const toggleSelected = (id: string) => {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id]
}

const rerunSelected = async () => {
  if (selectedIds.value.length === 0) return
  rerunning.value = true
  try {
    const created = await handleRerun(jobId.value, { plan_item_ids: selectedIds.value })
    if (created) router.push(`/workspace/imports/${created.id}`)
  } finally {
    rerunning.value = false
  }
}

const rerunFailed = async () => {
  rerunning.value = true
  try {
    const created = await handleRerun(jobId.value, { failed_only: true })
    if (created) router.push(`/workspace/imports/${created.id}`)
  } finally {
    rerunning.value = false
  }
}

const restart = async () => {
  if (!job.value) return
  restarting.value = true
  try {
    const created = await handleCreateDryRun({
      template_id: job.value.template_id,
      version_id: job.value.template_version_id,
      snapshot_id: job.value.snapshot_id,
      kind: 'dry_run',
    })
    if (created) router.push(`/workspace/imports/${created.id}`)
  } finally {
    restarting.value = false
  }
}

const sendDiscussion = (body: string) => addDiscussion(body)

onMounted(async () => {
  if (workspaceStore.workspaces.length === 0) await handleFetchWorkspaces()
  await workspaceStore.resolveCurrentRole()
  await load()
  await loadDiscussion()
})
onUnmounted(stop)
</script>

<style scoped>
.import-job h1, .import-job h2 { margin: 16px 0 8px; color: #1c1917; }
.import-job p, .import-job__muted { color: #78716c; }
.import-job__header, .import-job__actions { display: flex; justify-content: space-between; gap: 12px; align-items: center; flex-wrap: wrap; }
.import-job__error { padding: 12px; border-radius: 10px; background: #fef2f2; color: #b91c1c; }
.import-job__tree { list-style: none; margin: 0; padding: 0; }
.import-job__tree li { display: flex; gap: 8px; align-items: center; padding: 8px 0; border-bottom: 1px solid #f5f5f4; }
@media (max-width: 800px) { .import-job__header { flex-direction: column; align-items: stretch; } }
</style>
