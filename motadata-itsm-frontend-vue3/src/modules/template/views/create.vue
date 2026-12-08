<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <TemplateForm
      v-if="!loading"
      :avoid-default-value="route.query.cloningId ? true : false"
      :module-name="moduleName"
      :processing="processing"
      :default-value="defaultValue"
      @submit="createTemplate"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { createTemplateApi, getTemplateApi } from '../templates-api'
import TemplateForm from '../components/template-form.vue'

defineOptions({ name: 'CreateTemplate' })

const { t } = useI18n()
const router = useRouter()
const route = useRoute()
const { getModuleRoute } = useModules()

const moduleName = route.query.type || route.query.moduleName
const processing = ref(false)
const defaultValue = ref({})
const loading = ref(true)

// created() equivalent
if (route.query.cloningId) {
  getTemplateApi(moduleName, route.query.cloningId).then(
    (data) => {
      defaultValue.value = {
        ...data,
        id: undefined,
        name: `${t('copy_of')} ${data.name}`,
      }
      nextTick(() => (loading.value = false))
    },
    () => router.replace({ name: '404' })
  )
} else {
  loading.value = false
}

function createTemplate(data) {
  processing.value = true
  createTemplateApi(moduleName, data)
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
