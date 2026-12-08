<template>
  <WakeOnLanSchedulerForm
    :default-value="defaultValue"
    :processing="processing"
    @submit="handleSubmit"
  />
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { createWOLSchedulerApi } from '../../api/wake-on-lan-api.js'
import WakeOnLanSchedulerForm from '../../components/wake-on-lan/wake-on-lan-scheduler-form.vue'

defineOptions({ name: 'CreateWOLScheduler' })

const router = useRouter()
const { getModuleRoute } = useModules()

const processing = ref(false)
const defaultValue = {
  flotoSchedule: {},
}

const handleSubmit = (data) => {
  processing.value = true
  return createWOLSchedulerApi(data)
    .then(() => {
      router.push(getModuleRoute('asset-management', 'wake-on-lan'))
    })
    .finally(() => (processing.value = false))
}
</script>
