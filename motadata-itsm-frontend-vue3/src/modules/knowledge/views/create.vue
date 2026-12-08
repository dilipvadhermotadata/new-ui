<template>
  <KnowledgeForm
    :processing="processing"
    :default-value="defaultKb"
    with-submit
    @submit="handleSubmit"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import KnowledgeForm from '../components/knowledge-form.vue'
import { createKnowledgeApi } from '../knowledge-api'

defineOptions({ name: 'Create' })

const route = useRoute()
const router = useRouter()

const processing = ref(false)

const defaultKb = computed(() => {
  const p = window.history.state || {}
  const folderId = p.selectedFolder ? p.selectedFolder.id : undefined
  return {
    status: 'draft',
    folderId,
    ...(p.subject ? { subject: p.subject } : {}),
    ...(p.fileAttachments ? { fileAttachments: p.fileAttachments } : {}),
    ...(p.content ? { content: p.content } : {}),
  }
})

const handleSubmit = (data) => {
  processing.value = true
  createKnowledgeApi(data)
    .then((resp) => {
      // Use proper Vue 3 route navigation
      const to = { name: 'knowledge.read', params: { id: resp.id } }
      router.push(to)
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
