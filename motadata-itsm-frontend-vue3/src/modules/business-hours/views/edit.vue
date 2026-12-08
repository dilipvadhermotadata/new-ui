<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <BusinessHourForm
      v-if="!loading"
      :processing="processing"
      :default-value="defaultBusinessHour"
      @submit="handleSaveBusinessHour"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import BusinessHourForm from '../components/business-hour-form.vue'
import { getBusinessHourApi, updateBusinessHourApi } from '../business-hours-api'

defineOptions({ name: 'EditBusinessHour' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const loading = ref(true)
const processing = ref(false)
const defaultBusinessHour = ref({
  workingHourType: 'all_time',
  holidays: [],
  weekDayTimes: [],
})

// created() equivalent
getBusinessHourApi(route.params.id).then(
  (data) => {
    if (availableModulesInLicense.value.indexOf('customBusinessHour') === -1 && data.canEdit) {
      return router.replace({ name: 'upgrade-plan' })
    }
    defaultBusinessHour.value = data
    loading.value = false
  },
  () => router.replace({ name: '404' })
)

function handleSaveBusinessHour(data) {
  processing.value = true
  updateBusinessHourApi(data)
    .then(() => router.push(getModuleRoute('business-hours', '')))
    .finally(() => (processing.value = false))
}
</script>
