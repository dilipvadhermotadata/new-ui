<template>
  <FlotoContentLoader :loading="loading" skeleton="form" class="flex flex-col">
    <ApprovalForm
      v-if="!loading"
      :key="renderCount"
      :default-value="defaultApproval"
      :back-route="backRoute"
      :support-data="supportData"
      :processing="processing"
      @module-change="handleModuleChange"
      @asset-type-module-change="handleAssetTypeModuleChange"
      @save="handleSave"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useI18n } from '@/composables/useI18n'
import {
  getSupportDataApi,
  createApprovalWorkflowApi,
  getApprovalWorkflowApi,
} from '../approval-api'
import { getModuleOptions } from '@utils/handle-modules-permissions'
import { approvalAvailableModules } from '../helper/approval-available-modules'
import ApprovalForm from '../components/approval-form.vue'

defineOptions({ name: 'CreateApproval' })

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { getModuleRoute } = useModules()

const props = defineProps({
  parentId: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
})

const loading = ref(true)
const processing = ref(false)
const supportData = ref({})
const defaultApproval = ref({
  moduleName: props.moduleName || route.query.moduleName || Constants.REQUEST,
  parentId: props.parentId,
  assetTypeModuleName: Constants.ASSET_HARDWARE,
  qualifications: {
    groups: [],
    operators: [],
  },
  actions: [],
})
const renderCount = ref(1)

const availalbeModulesBasedOnLicense = computed(() => {
  return getModuleOptions(approvalAvailableModules, true)
})

const backRoute = computed(() => {
  if (defaultApproval.value.moduleName === Constants.SERVICE_CATALOG) {
    return getModuleRoute('service-catalog', 'edit', {
      params: { id: props.parentId },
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

watch(
  () => defaultApproval.value.moduleName,
  (newValue) => {
    if ([Constants.ASSET, Constants.ASSET_UPDATE].indexOf(newValue) === -1) {
      return
    }
    nextTick(() => {
      handleAssetTypeModuleChange(Constants.ASSET_HARDWARE)
    })
  },
  { immediate: true }
)

// created() equivalent
const setup = route.query._setup
if (setup) {
  try {
    const decodedSetup = JSON.parse(atob(decodeURIComponent(setup)))
    if (decodedSetup.defaultData.currentModule) {
      defaultApproval.value = {
        ...defaultApproval.value,
        moduleName: decodedSetup.defaultData.currentModule,
      }
    }
  } catch (e) {}
}
let p = Promise.resolve()
if (route.query.cloningId) {
  p = getCloningItemData()
}

if (!(props.moduleName || route.query.moduleName)) {
  defaultApproval.value.moduleName = availalbeModulesBasedOnLicense.value[0].value
}

p.then(() => {
  const moduleName =
    [Constants.ASSET, Constants.ASSET_UPDATE].indexOf(defaultApproval.value.moduleName) >= 0
      ? defaultApproval.value.assetTypeModuleName
      : defaultApproval.value.moduleName
  getSupportData(moduleName, props.parentId)
})

function getCloningItemData() {
  return getApprovalWorkflowApi(defaultApproval.value.moduleName, route.query.cloningId).then(
    (data) => {
      defaultApproval.value = {
        ...data,
        id: undefined,
        name: `${t('copy_of')} ${data.name}`,
      }
      renderCount.value++
    }
  )
}

function getSupportData(moduleName, parentId) {
  getSupportDataApi(moduleName, parentId).then((data) => {
    supportData.value = Object.freeze(data)
    loading.value = false
  })
}

function handleModuleChange(moduleName) {
  defaultApproval.value = {
    ...defaultApproval.value,
    moduleName,
  }
  if ([Constants.ASSET, Constants.ASSET_UPDATE].indexOf(moduleName) === -1) {
    getSupportData(moduleName)
  }
}

function handleAssetTypeModuleChange(assetTypeModuleName) {
  defaultApproval.value = {
    ...defaultApproval.value,
    assetTypeModuleName,
  }
  getSupportData(assetTypeModuleName)
}

function handleSave(approval) {
  processing.value = true
  return createApprovalWorkflowApi({
    ...approval,
    parentId: props.parentId,
    ...(route.query.moduleName === Constants.ASSET_UPDATE
      ? {
          workflowCategory: Constants.MAKER_CHECKER,
        }
      : {}),
  })
    .then(() => {
      router.push(backRoute.value)
    })
    .catch(() => (processing.value = false))
}
</script>
