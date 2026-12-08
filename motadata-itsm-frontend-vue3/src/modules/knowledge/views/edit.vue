<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <KnowledgeForm
      v-if="defaultKb"
      :processing="processing"
      with-submit
      :default-value="defaultKb"
      @submit="handleSubmit"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import KnowledgeForm from '../components/knowledge-form.vue'
import { updateKnowledgeApi, getKnowledgeApi } from '../knowledge-api'

defineOptions({ name: 'Edit' })

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const processing = ref(false)
const defaultKb = ref(null)

const getKb = () => {
  getKnowledgeApi(route.params.id)
    .then((data) => {
      defaultKb.value = data
      loading.value = false
    })
    .catch(() => router.replace({ name: '404' }))
}

const handleSubmit = (data) => {
  processing.value = true
  data.status = 'draft'
  updateKnowledgeApi(data)
    .then((resp) => {
      const cm = (globalThis && globalThis.$currentModule) || (window && window.$currentModule)
      const to = cm
        ? cm.getRoute('read', { params: { id: resp.id } })
        : { name: 'knowledge.read', params: { id: resp.id } }
      router.push(to)
    })
    .finally(() => {
      processing.value = false
    })
}

onMounted(() => {
  getKb()
})
</script>
