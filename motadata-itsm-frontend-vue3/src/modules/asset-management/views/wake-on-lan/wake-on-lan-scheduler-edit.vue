<template>
  <FlotoContentLoader :loading="loading" class="flex flex-col flex-1">
    <WakeOnLanSchedulerForm
      :default-value="defaultScheduler"
      :processing="processing"
      @submit="handleSubmit"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { updateWOLSchedulerApi, getWOLSchedulerApi } from '../../api/wake-on-lan-api.js'
import WakeOnLanSchedulerForm from '../../components/wake-on-lan/wake-on-lan-scheduler-form.vue'

defineOptions({ name: 'EditWOLScheduler' })

const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const defaultScheduler = ref({})
const loading = ref(true)
const processing = ref(false)

onMounted(() => {
  getWOLSchedulerApi(route.params.id).then((data) => {
    defaultScheduler.value = data
    loading.value = false
  })
})

const handleSubmit = (scheduler) => {
  processing.value = true
  return updateWOLSchedulerApi(scheduler)
    .then(() => {
      router.push(getModuleRoute('asset-management', 'wake-on-lan'))
    })
    .finally(() => (processing.value = false))
}
</script>
