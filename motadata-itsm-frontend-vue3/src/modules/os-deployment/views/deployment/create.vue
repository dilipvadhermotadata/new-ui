<template>
  <DeploymentForm
    :default-value="defaultDeployment"
    :processing="processing"
    @submit="handleSave"
  />
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useModules } from '@/composables/useModules'
import { createDeploymentTaskApi } from '../../os-deployment-api'
import DeploymentForm from '../../components/deployment-form.vue'

defineOptions({ name: 'CreateDeployment' })

const router = useRouter()
const { getModuleRoute } = useModules()

const processing = ref(false)

const defaultDeployment = reactive({
  deploymentName: '',
  imageId: undefined,
  startDate: '',
  expiresOn: '',
})

function handleSave(data) {
  processing.value = true
  createDeploymentTaskApi(data)
    .then(() => {
      router.push(getModuleRoute('os-deployment', 'deployment-list'))
    })
    .finally(() => (processing.value = false))
}
</script>
