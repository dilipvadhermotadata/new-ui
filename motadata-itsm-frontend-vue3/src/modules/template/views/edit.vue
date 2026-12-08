<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <TemplateForm
      v-if="defaultValue.id"
      avoid-default-value
      :loading="loading"
      :module-name="moduleName"
      :processing="processing"
      :default-value="defaultValue"
      @submit="updateTemplate"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { updateTemplateApi, getTemplateApi } from '../templates-api'
import TemplateForm from '../components/template-form.vue'

defineOptions({ name: 'UpdateTemplate' })

const router = useRouter()
const route = useRoute()
const { getModuleRoute } = useModules()

const moduleName = route.query.type || route.query.moduleName
const processing = ref(false)
const defaultValue = ref({})
const loading = ref(true)

// created() equivalent
getTemplateApi(moduleName, route.params.id).then(
  (data) => {
    defaultValue.value = data
    loading.value = false
  },
  () => router.replace({ name: '404' })
)

function updateTemplate(data) {
  processing.value = true
  updateTemplateApi(moduleName, data)
    .then(() => {
      router.push(
        getModuleRoute('templates', '', {
          query: { type: moduleName },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
