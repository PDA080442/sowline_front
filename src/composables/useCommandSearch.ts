import { ref } from 'vue'

import { useImportsApi, useSourcesApi, useTemplatesApi } from '@/composables/Requests'
import { getImportLabel } from '@/models/imports'
import { useWorkspaceStore } from '@/stores/workspace'

export interface SearchHit {
  id: string
  title: string
  subtitle: string
  to: string
}

export function useCommandSearch() {
  const query = ref('')
  const loading = ref(false)
  const hits = ref<SearchHit[]>([])
  const workspaceStore = useWorkspaceStore()

  const run = async () => {
    const q = query.value.trim().toLowerCase()
    const workspaceId = workspaceStore.currentWorkspaceId
    if (q.length < 2 || !workspaceId) {
      hits.value = []
      return
    }
    loading.value = true
    try {
      const templatesApi = useTemplatesApi()
      const sourcesApi = useSourcesApi()
      const importsApi = useImportsApi()
      const [templates, files, sheets, jobs] = await Promise.all([
        templatesApi.listTemplates(workspaceId).catch(() => []),
        sourcesApi.listFiles(workspaceId).catch(() => []),
        sourcesApi.listGoogleSheets(workspaceId).catch(() => []),
        importsApi.listJobs(workspaceId).catch(() => []),
      ])
      const next: SearchHit[] = []
      for (const template of templates) {
        if (template.name.toLowerCase().includes(q)) {
          next.push({
            id: `t-${template.id}`,
            title: template.name,
            subtitle: 'Шаблон',
            to: `/workspace/templates/${template.id}`,
          })
        }
      }
      for (const file of files) {
        if (file.name.toLowerCase().includes(q)) {
          next.push({
            id: `f-${file.id}`,
            title: file.name,
            subtitle: 'Файл',
            to: `/workspace/sources/files/${file.id}`,
          })
        }
      }
      for (const sheet of sheets) {
        if (sheet.name.toLowerCase().includes(q)) {
          next.push({
            id: `g-${sheet.id}`,
            title: sheet.name,
            subtitle: 'Google Sheets',
            to: `/workspace/sources/google/${sheet.id}`,
          })
        }
      }
      for (const job of jobs) {
        const label = `${getImportLabel(job.kind)} ${job.id}`
        if (label.toLowerCase().includes(q) || job.id.toLowerCase().includes(q)) {
          next.push({
            id: `j-${job.id}`,
            title: `${getImportLabel(job.kind)} · ${job.id.slice(0, 8)}`,
            subtitle: getImportLabel(job.status),
            to: `/workspace/imports/${job.id}`,
          })
        }
      }
      hits.value = next.slice(0, 8)
    } finally {
      loading.value = false
    }
  }

  const clear = () => {
    hits.value = []
    query.value = ''
  }

  return { query, loading, hits, run, clear }
}
