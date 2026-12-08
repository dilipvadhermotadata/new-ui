<template>
  <ResponseTemplateForm :default-value="defaultData" :processing="false" @submit="handleSave" />
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import ResponseTemplateForm from '../components/response-template-form.vue'
import { createResponseTemplateApi } from '../response-template-api'

defineOptions({ name: 'CreateResponseTemplate' })

const router = useRouter()
const { getModuleRoute } = useModules()

const defaultData = {}
const processing = ref(false)

function handleSave(data) {
  processing.value = true
  createResponseTemplateApi(data)
    .then(() => {
      router.push(getModuleRoute('response-template', ''))
    })
    .finally(() => (processing.value = false))
}
</script>
