<template>
  <section class="lifecycle" aria-labelledby="template-lifecycle-title">
    <h2 id="template-lifecycle-title">Черновик и ревью</h2>
    <v-textarea
      v-model="note"
      label="Заметка версии"
      variant="outlined"
      rows="2"
      :disabled="!editable"
      hide-details
    />
    <div class="lifecycle__actions">
      <v-btn
        v-if="editable"
        variant="outlined"
        class="text-none"
        :loading="noteLoading"
        @click="emit('save-note', note)"
      >
        Сохранить заметку
      </v-btn>
      <v-btn
        v-if="canEdit && !editable"
        variant="tonal"
        class="text-none"
        @click="emit('new-version')"
      >
        Продолжить в новом черновике
      </v-btn>
      <v-btn
        v-if="canPublish && status !== 'archived'"
        variant="text"
        class="text-none"
        @click="emit('archive')"
      >
        В архив
      </v-btn>
    </div>

    <div v-if="canPublish && status === 'in_review'" class="lifecycle__review">
      <h3>Решение ревью</h3>
      <v-textarea
        v-model="reviewComment"
        label="Комментарий"
        variant="outlined"
        rows="2"
        hide-details
      />
      <div class="lifecycle__actions">
        <v-btn color="primary" class="text-none" @click="emit('review', 'approved', reviewComment)"
          >Одобрить и опубликовать</v-btn
        >
        <v-btn
          color="warning"
          variant="outlined"
          class="text-none"
          @click="emit('review', 'rejected', reviewComment)"
          >Вернуть в черновик</v-btn
        >
      </div>
    </div>

    <div class="lifecycle__review">
      <h3>Комментарии</h3>
      <p v-if="comments.length === 0" class="lifecycle__empty">Комментариев нет.</p>
      <ul v-else>
        <li v-for="comment in comments" :key="comment.id">
          <span>{{ comment.body }}</span>
        </li>
      </ul>
      <v-text-field
        v-if="canEdit"
        v-model="commentBody"
        label="Новый комментарий"
        variant="outlined"
        hide-details
        @keydown.enter.prevent="sendComment"
      />
    </div>

    <div v-if="versions.length > 1" class="lifecycle__review">
      <h3>Сравнение версий</h3>
      <div class="lifecycle__compare">
        <v-select
          v-model="left"
          :items="versions"
          item-title="version_number"
          item-value="id"
          label="Слева"
          variant="outlined"
          density="comfortable"
          hide-details
        />
        <v-select
          v-model="right"
          :items="versions"
          item-title="version_number"
          item-value="id"
          label="Справа"
          variant="outlined"
          density="comfortable"
          hide-details
        />
        <v-btn
          variant="outlined"
          class="text-none"
          :disabled="!left || !right || left === right"
          @click="emit('compare', left, right)"
        >
          Сравнить
        </v-btn>
      </div>
      <div v-if="compareResult" class="lifecycle__diff">
        <p>
          Версии {{ compareResult.left_version_number }} и {{ compareResult.right_version_number }}
        </p>
        <p v-if="compareResult.added_rules.length">
          Добавлены: {{ compareResult.added_rules.join(', ') }}
        </p>
        <p v-if="compareResult.removed_rules.length">
          Удалены: {{ compareResult.removed_rules.join(', ') }}
        </p>
        <ul>
          <li v-for="(change, index) in compareResult.changed_rules" :key="index">
            {{ change.name || 'Правило' }}:
            {{ (change.fields || []).join(', ') || 'изменены поля' }}
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import type { ReviewComment, TemplateVersionSummary, VersionCompare } from '@/types'

const props = defineProps<{
  noteValue: string
  editable: boolean
  canEdit: boolean
  canPublish: boolean
  status: string
  comments: ReviewComment[]
  versions: TemplateVersionSummary[]
  compareResult: VersionCompare | null
  noteLoading?: boolean
}>()

const emit = defineEmits<{
  'save-note': [note: string]
  'new-version': []
  archive: []
  review: [decision: 'approved' | 'rejected', comment: string]
  comment: [body: string]
  compare: [left: string, right: string]
}>()

const note = ref(props.noteValue)
const reviewComment = ref('')
const commentBody = ref('')
const left = ref(props.versions[0]?.id ?? '')
const right = ref(props.versions[1]?.id ?? props.versions[0]?.id ?? '')

watch(
  () => props.noteValue,
  (value) => {
    note.value = value
  },
)

const sendComment = () => {
  const body = commentBody.value.trim()
  if (!body) return
  emit('comment', body)
  commentBody.value = ''
}
</script>

<style scoped>
.lifecycle {
  margin-top: 24px;
  padding: 16px;
  border: 1px solid #e7e5e4;
  border-radius: 12px;
  background: #fff;
}
.lifecycle h2,
.lifecycle h3 {
  margin: 0 0 12px;
  color: #1c1917;
}
.lifecycle h3 {
  margin-top: 16px;
  font-size: 1rem;
}
.lifecycle__actions,
.lifecycle__compare {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  margin-top: 12px;
}
.lifecycle__empty,
.lifecycle p {
  color: #78716c;
}
.lifecycle ul {
  margin: 0;
  padding-left: 18px;
}
.lifecycle__compare .v-select {
  max-width: 160px;
}
</style>
