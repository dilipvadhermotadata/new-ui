<template>
  <FlotoContentLoader :loading="loading" class="flex flex-col">
    <SyncRuleForm
      :default-value="defaultValue"
      :processing="processing"
      :support-data="supportData"
      :module-name="moduleName"
      :back-route="backRoute"
      @submit="handleCreateSyncRule"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useModules } from '@/composables/useModules'
import SyncRuleForm from '../../components/asset-type/sync-rule-form.vue'
import { createSyncRuleApi, getSyncRuleApi, getSupportDataApi } from '../../api/sync-rule-api.js'

defineOptions({ name: 'CreateSyncRule' })

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const modules = useModules()

const moduleName = route.query.moduleName
const type = route.query.type
const parentId = route.query.parentId

const defaultValue = ref({
  qualifications: {
    groups: [],
    operators: [],
  },
  syncRuleActions: [],
  enabled: true,
})
const processing = ref(false)
const loading = ref(true)
const supportData = ref({})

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

const getCloningItemData = () => {
  return getSyncRuleApi(route.query.cloningId).then((data) => {
    defaultValue.value = {
      ...data,
      id: undefined,
      name: `${t('copy_of')} ${data.name}`,
    }
  })
}

const getSupportData = () => {
  const resolvedModuleName = moduleName === Constants.ASSET ? Constants.ASSET_HARDWARE : moduleName
  getSupportDataApi(resolvedModuleName).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

const handleCreateSyncRule = (data) => {
  processing.value = true
  createSyncRuleApi(moduleName, parentId, data)
    .then(({ id }) => {
      processing.value = false
      router.push(backRoute.value)
    })
    .finally(() => (processing.value = false))
}

// created lifecycle
let p = Promise.resolve()
if (route.query.cloningId) {
  p = getCloningItemData()
}
p.then(() => {
  getSupportData()
})
</script>
