<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <ResponseTemplateForm
      v-if="defaultData.id"
      :default-value="defaultData"
      :processing="processing"
      @submit="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import ResponseTemplateForm from '../components/response-template-form.vue'
import { getResponseTemplateApi, updateResponseTemplateApi } from '../response-template-api'

defineOptions({ name: 'EditResponseTemplate' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const defaultData = ref({})

getResponseTemplateApi(route.params.id).then(
  (data) => {
    defaultData.value = data
    loading.value = false
  },
  () => router.replace({ name: '404' })
)

function handleSave(data) {
  processing.value = true
  updateResponseTemplateApi(data)
    .then(() => router.push(getModuleRoute('response-template', '')))
    .finally(() => (processing.value = false))
}
</script>
