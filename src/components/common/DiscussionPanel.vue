<template>
  <section class="discussion" aria-labelledby="discussion-title">
    <h2 id="discussion-title">Обсуждение</h2>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="comments.length === 0">Заметок пока нет. Их видят участники этого шаблона или прогона.</p>
    <ul v-else>
      <li v-for="comment in comments" :key="comment.id">
        <span>{{ comment.body }}</span>
        <small>{{ comment.author_id || 'участник' }}</small>
      </li>
    </ul>
    <v-textarea v-if="canEdit" v-model="body" label="Комментарий" variant="outlined" rows="2" hide-details />
    <v-btn v-if="canEdit" class="text-none mt-2" color="primary" variant="tonal" :disabled="!body.trim()" @click="send">Отправить</v-btn>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import type { DiscussionComment } from '@/types'

defineProps<{
  comments: DiscussionComment[]
  canEdit: boolean
  error?: string
}>()

const emit = defineEmits<{ send: [body: string] }>()
const body = ref('')

const send = () => {
  const text = body.value.trim()
  if (!text) return
  emit('send', text)
  body.value = ''
}
</script>

<style scoped>
.discussion { margin-top: 20px; padding: 16px; border: 1px solid #e7e5e4; border-radius: 12px; background: #fff; }
.discussion h2 { margin: 0 0 8px; color: #1c1917; }
.discussion p, .discussion small { color: #78716c; }
.discussion ul { margin: 0 0 12px; padding: 0; list-style: none; }
.discussion li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f5f5f4; }
</style>
