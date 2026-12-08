<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <ApprovalForm
      v-if="defaultApproval.id"
      :default-value="defaultApproval"
      :back-route="backRoute"
      :support-data="supportData"
      :processing="processing"
      @save="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import {
  getSupportDataApi,
  getApprovalWorkflowApi,
  updateApprovalWorkflowApi,
} from '../approval-api'
import ApprovalForm from '../components/approval-form.vue'

defineOptions({ name: 'EditApproval' })
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultApproval = ref({})

const backRoute = computed(() => {
  if (defaultApproval.value.moduleName === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: defaultApproval.value.parentId },
      // tabName must be a query param — the catalog edit route is `:id` only, so
      // vue-router 4 discards it from params and the page falls back to its first tab.
      query: { tabName: 'approval' },
    })
  }

  // history.state — keeps the URL clean (no ?moduleName=...) while still
  // landing the list on the originating module's tab. list.vue reads
  // window.history.state.moduleName on mount.
  return getModuleRoute('approval', '', {
    state: { moduleName: defaultApproval.value.moduleName },
  })
})

// created() equivalent
getApproval(route.params.moduleName, route.params.id)

function getApproval(moduleName, id) {
  return getApprovalWorkflowApi(moduleName, id).then(
    (response) => {
      defaultApproval.value = response
      return getSupportData(
        defaultApproval.value.assetTypeModuleName || defaultApproval.value.moduleName,
        response.parentId
      )
    },
    () => router.replace({ name: '404' })
  )
}

function getSupportData(moduleName, parentId) {
  getSupportDataApi(moduleName, parentId).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

function handleSave(approval) {
  processing.value = true
  return updateApprovalWorkflowApi(approval.moduleName, approval)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}
</script>
