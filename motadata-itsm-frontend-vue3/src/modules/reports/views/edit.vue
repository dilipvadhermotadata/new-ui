<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <ReportForm
      v-if="defaultValue.id"
      :default-value="defaultValue"
      :processing="processing"
      @submit="handleSubmit"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLicenseComputed } from '@/state/license/helpers'
import ReportForm from '../components/report-form.vue'
import { getReportApi, updateReportApi } from '../reports-api'

defineOptions({ name: 'EditReport' })

const route = useRoute()
const router = useRouter()
const { availableModules } = useLicenseComputed()

const defaultValue = ref({})
const processing = ref(false)
const loading = ref(true)

onMounted(() => {
  getReportApi(route.params.moduleName, route.params.id)
    .then((data) => {
      if ((availableModules.value || []).indexOf('customReport') === -1 && data.canEdit) {
        return router.push({ name: 'upgrade-plan' })
      }
      defaultValue.value = data
      loading.value = false
    })
    .catch(() => router.replace({ name: '404' }))
})

function handleSubmit(report) {
  processing.value = true
  updateReportApi(report)
    .then((data) => {
      router.replace({
        name: 'reports.preview',
        params: { moduleName: report.moduleName, id: data.id },
      })
    })
    .finally(() => (processing.value = false))
}
</script>
