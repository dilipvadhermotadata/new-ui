<template>
  <FlotoContentLoader
    class="h-full"
    :loading="loading"
    skeleton="detail-v2"
    :skeleton-props="{ description: true }"
  >
    <DetailV2
      v-if="assetConfiguration.id"
      :resource="assetConfiguration"
      :module-name="moduleName"
      :disabled="disabled"
      :update-api="update"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @refresh="refreshConfiguration"
    >
      <template #before-title>
        <FlotoBackButton
          id="back-btn"
          :to="getModuleRoute('asset-management', 'asset-configuration')"
          class="text-neutral-light mr-2 mt-1"
        />
      </template>
      <template #actions>
        <AssetConfigurationActionMenu
          :asset-configuration="assetConfiguration"
          :module-name="moduleName"
          :disabled="disabled"
          :update-api="update"
          @archive="handleArchive"
          @refresh="refreshConfiguration"
        />
      </template>
    </DetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, markRaw } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import DetailV2 from '../../components/asset-configuration/detail/detail-v2.vue'
import AssetConfigurationActionMenu from '../../components/asset-configuration/action-menu.vue'
import AssetConfigurationComputerTab from '../../components/asset-configuration/computer-tab.vue'
import AssetConfigurationUsbComponentTab from '../../components/asset-configuration/usb-selection-tab.vue'
import AssetConfigurationInstallationTab from '../../components/asset-configuration/installation-tab.vue'
import AuditContainer from '@/components/audit/audit-container.vue'
import { getApi, updateApi, deleteApi } from '@/modules/remote-deployment/remote-deployment-api'

defineOptions({ name: 'AssetConfigurationDetailView' })

const { tc } = useI18n()
const { getModuleRoute } = useModules()

// Width/sidebar props are what the legacy two-column shell read; the V2 shell sizes
// and persists its own sidebar, but view.vue and other hosts still pass them.
const props = defineProps({
  useTransition: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  moduleName: {
    type: String,
    default: undefined,
  },
  defaultSidebarVisible: { type: Boolean, default: false },
  resourceId: { type: [String, Number], default: undefined },
  sidebarWidth: { type: Object, default: () => ({ size: 2 }) },
  detailWidth: { type: Object, default: () => ({ size: 10 }) },
})

const emit = defineEmits(['delete'])

const moduleName = computed(() => props.moduleName || constants.ASSET_CONFIGURATION)
const assetConfiguration = ref({})
const activeTabKey = ref('computers')
const allowedTabs = ref([])
const tabsRerenderCount = ref(1)
const loading = ref(false)
const error = ref(null)

const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

const setTabs = () => {
  const tabs = [
    {
      id: 'computers',
      name: tc('endpoint', 2),
      component: markRaw(AssetConfigurationComputerTab),
    },
    {
      id: 'configuration',
      name: tc('configuration'),
      component: markRaw(AssetConfigurationUsbComponentTab),
    },
    {
      id: 'deployment',
      name: tc('deployment'),
      component: markRaw(AssetConfigurationInstallationTab),
    },
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: markRaw(AuditContainer),
      componentProps: {
        moduleName: constants.ASSET_CONFIGURATION_DEPLOYMENT,
      },
    },
  ]
  allowedTabs.value = Object.freeze(tabs)
}

const getAssetConfiguration = () => {
  assetConfiguration.value = {}
  error.value = null
  // The id-less `asset-configuration-detail` route mounts this with no record.
  if (props.resourceId == null || props.resourceId === '') return Promise.resolve()
  loading.value = true
  return getApi(props.resourceId, moduleName.value)
    .then((data) => {
      assetConfiguration.value = data
      setTabs()
      return data
    })
    .catch((e) => {
      error.value = e
    })
    .finally(() => {
      loading.value = false
    })
}

const refreshConfiguration = () => {
  return getApi(props.resourceId, moduleName.value).then((data) => {
    assetConfiguration.value = data
    return data
  })
}

const update = (change, forceUpdate = false) => {
  if (Object.keys(change).length) {
    if (
      forceUpdate !== true &&
      'remoteDeployStage' in change &&
      change.remoteDeployStage === 'ready_to_deploy'
    ) {
      return Promise.resolve()
    }
    return updateApi(
      {
        id: assetConfiguration.value.id,
        type: assetConfiguration.value.type,
        ...change,
      },
      moduleName.value
    ).then((data) => {
      assetConfiguration.value = { ...assetConfiguration.value, ...data }
      return data
    })
  }
  return refreshConfiguration()
}

const handleArchive = () => {
  deleteApi(assetConfiguration.value.id, moduleName.value).then(() => emit('delete'))
}

watch(
  () => props.resourceId,
  () => getAssetConfiguration(),
  { immediate: true }
)
</script>
