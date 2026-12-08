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
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import BusinessHourForm from '../components/business-hour-form.vue'
import { createBusinessHourApi, getBusinessHourApi } from '../business-hours-api'

defineOptions({ name: 'CreateBusinessHour' })

const router = useRouter()
const { t } = useI18n()
const { getModuleRoute } = useModules()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const cloningId = window.history.state?.cloningId

const loading = ref(false)
const processing = ref(false)
const defaultBusinessHour = ref({
  workingHourType: 'all_time',
  holidays: [],
  excludedTimes: [],
  weekDayTimes: [],
})

// created() equivalent
if (availableModulesInLicense.value.indexOf('customBusinessHour') === -1) {
  router.replace({ name: 'upgrade-plan' })
} else if (cloningId) {
  loading.value = true
  getBusinessHourApi(cloningId).then(
    (data) => {
      defaultBusinessHour.value = {
        ...data,
        id: undefined,
        name: t('copy_of_name', { name: data.name }),
        weekDayTimes: stripIds(data.weekDayTimes),
        excludedTimes: stripIds(data.excludedTimes),
        holidays: stripIds(data.holidays),
      }
      loading.value = false
    },
    () => router.replace({ name: '404' })
  )
}

// child ids belong to the source record; a POST must create fresh rows
function stripIds(list = []) {
  return list.map(({ id, breakTimes, ...rest }) => ({
    ...rest,
    ...(breakTimes ? { breakTimes: stripIds(breakTimes) } : {}),
  }))
}

function handleSaveBusinessHour(data) {
  processing.value = true
  createBusinessHourApi(data)
    .then(() => router.push(getModuleRoute('business-hours', '')))
    .finally(() => (processing.value = false))
}
</script>
