<template>
  <FlotoContentLoader :loading="loading" class="flex flex-col">
    <SyncRuleForm
      v-if="defaultSyncRule.id"
      :default-value="defaultSyncRule"
      :support-data="supportData"
      :module-name="moduleName"
      :back-route="backRoute"
      :processing="processing"
      @submit="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { getSyncRuleApi, updateSyncRuleApi, getSupportDataApi } from '../../api/sync-rule-api.js'
import SyncRuleForm from '../../components/asset-type/sync-rule-form.vue'

defineOptions({ name: 'EditSyncRule' })

const route = useRoute()
const router = useRouter()
const modules = useModules()

const moduleName = route.query.moduleName
const type = route.query.type
const parentId = route.query.parentId

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultSyncRule = ref({})
const pendingChanges = ref(null)

const backRoute = computed(() => {
  return modules.getModuleRoute('asset-management', 'edit-asset-type', {
    params: {
      id: parentId,
    },
    query: {
      moduleName: moduleName,
      type: type,
      tabName: 'sync_rule',
    },
  })
})

const getSyncRule = (id) => {
  return getSyncRuleApi(id).then(
    (response) => {
      defaultSyncRule.value = response
      return getSupportData()
    },
    () => router.replace({ name: '404' })
  )
}

const getSupportData = () => {
  const resolvedModuleName = moduleName === Constants.ASSET ? Constants.ASSET_HARDWARE : moduleName
  getSupportDataApi(resolvedModuleName).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

const handleSave = (syncRule) => {
  return updateSyncRuleApi(syncRule)
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => {
      processing.value = false
    })
}

// created lifecycle
getSyncRule(route.params.id)
</script>
