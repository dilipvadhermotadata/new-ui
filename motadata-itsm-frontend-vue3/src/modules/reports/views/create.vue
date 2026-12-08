<template>
  <ReportForm
    v-if="!cloningId || cloneLoaded"
    :key="renderCount"
    :default-value="defaultValue"
    :processing="processing"
    :report-clone-id="cloningId"
    @submit="handleSubmit"
  />
</template>

<script setup>
import { ref, computed, onMounted, provide } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
// import { useCurrentModule } from '@composables/useCurrentModule'
import ReportForm from '../components/report-form.vue'
import { reportAvailableModules } from '../helpers/report-available-modules'
import { getModuleOptions } from '@utils/handle-modules-permissions'
import { createReportApi, getReportApi } from '../reports-api'
import constants from '@constants'

defineOptions({ name: 'CreateReport' })

const route = useRoute()
const router = useRouter()
const { availableModules } = useLicenseComputed()
const modulesStore = useModulesStore()
// Provide legacy injection key expected by some child components
// provide('$currentModule', currentModuleApi)
const { t, tc } = useI18n()

const reportAvailableModulesList = reportAvailableModules
const cloningId = ref(window.history.state.cloningId)
const selectedModule = ref(window.history.state.selectedModule)
const defaultValue = ref({
  moduleName: selectedModule.value || constants.REQUEST,
  reportType: 'tabular',
  layout: 'portrait',
  qualifications: {
    groups: [],
    operators: [],
  },
  columns: [],
  chart: {
    topType: 'none',
    visulizationType: 'line',
  },
  top: 0,
  canEdit: true,
})

const renderCount = ref(1)
const processing = ref(false)
// Clone loads asynchronously; hold ReportForm until vulnType/patchType are
// present so its immediate watchers don't fetch supportedData/supportedQual
// without the required type param (backend 500 "Invalid parameter 0." — Bug 42808).
const cloneLoaded = ref(false)

const availalbeModulesBasedOnLicense = computed(() => {
  return getModuleOptions(reportAvailableModulesList)
})

onMounted(() => {
  if (cloningId.value) {
    getReportApi(selectedModule.value, cloningId.value)
      .then((data) => {
        defaultValue.value = {
          ...data,
          chart: !data.customQuery
            ? {
                ...data.chart,
                visulizationType: data.chart.visulizationType
                  ? data.chart.visulizationType
                  : 'line',
              }
            : {},
          id: undefined,
          name: `${t('copy_of_name', { name: data.name })}`,
        }
        cloneLoaded.value = true
        renderCount.value++
      })
      // Clone GET failed — no report to copy; go back to the list rather than
      // leaving the gated form unmounted (blank page) or re-firing the bad fetch.
      .catch(() => router.replace({ name: 'reports' }))
  }

  if (!selectedModule.value) {
    defaultValue.value.moduleName = availalbeModulesBasedOnLicense.value[0].value
  }

  if ((availableModules.value || []).indexOf('customReport') === -1) {
    return router.replace({ name: 'upgrade-plan' })
  }
})

function handleSubmit(report) {
  processing.value = true
  createReportApi(report)
    .then((data) => {
      router.replace(
        modulesStore.getModuleRoute('reports', 'preview', {
          params: {
            moduleName: report.moduleName,
            id: data.id,
          },
        })
      )
    })
    .finally(() => (processing.value = false))
}
</script>
