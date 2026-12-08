<template>
  <AutoTaskCreateForm
    :module-name="constants.TASK"
    :processing="processing"
    :avoid-default-value="false"
    :default-value="defaultValue"
    @submit="createAutoTaskCreate"
  />
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { defaultTask } from '@/data/task'
import CloneDeep from 'lodash/cloneDeep'
import AutoTaskCreateForm from '../components/auto-task-create-form.vue'
import { createAutoTaskCreateApi } from '../auto-task-create-api'

defineOptions({ name: 'CreateAutoTaskCreate' })

const router = useRouter()
const { getModuleRoute } = useModules()

const processing = ref(false)
const defaultValue = ref({
  flotoSchedule: {},
  ...CloneDeep(defaultTask),
})

function createAutoTaskCreate(data) {
  processing.value = true
  createAutoTaskCreateApi(data)
    .then(() => {
      router.push(getModuleRoute('auto-task-create', ''))
    })
    .finally(() => (processing.value = false))
}
</script>
