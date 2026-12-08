<template>
  <FlotoContentLoader :loading="loading" skeleton="form">
    <AutoTaskCreateForm
      v-if="defaultValue.id"
      avoid-default-value
      :loading="loading"
      :module-name="constants.TASK"
      :processing="processing"
      :default-value="defaultValue"
      @submit="updateAutoTaskCreate"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import AutoTaskCreateForm from '../components/auto-task-create-form.vue'
import { updateAutoTaskCreateApi, getAutoTaskCreateApi } from '../auto-task-create-api'

defineOptions({ name: 'UpdateAutoTaskCreate' })

const router = useRouter()
const route = useRoute()
const { getModuleRoute } = useModules()

const processing = ref(false)
const defaultValue = ref({})
const loading = ref(true)

onMounted(() => {
  getAutoTaskCreateApi(route.params.id).then(
    (data) => {
      loading.value = false
      defaultValue.value = data
    },
    () => router.replace({ name: '404' })
  )
})

function updateAutoTaskCreate(data) {
  processing.value = true
  updateAutoTaskCreateApi(data)
    .then(() => {
      router.push(getModuleRoute('auto-task-create', ''))
    })
    .finally(() => (processing.value = false))
}
</script>
