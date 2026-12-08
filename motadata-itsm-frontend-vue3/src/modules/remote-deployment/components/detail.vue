<template>
  <FlotoContentLoader
    class="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
  >
    <RemoteDeploymentDetailV2
      v-if="remoteDeployment.id"
      :disabled="disabled"
      :resource="remoteDeployment"
      :module-name="moduleName"
      :update-api="update"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabRenderKey"
      v-bind="{ ...attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @refresh="refreshDeployment"
    >
      <template #before-title>
        <FlotoBackButton
          v-if="isPage"
          id="back-btn"
          :to="backLink || getModuleRoute('remote-deployment')"
          class="text-neutral-light mr-2 mt-1"
        />
        <span v-else><slot /></span>
      </template>
      <template #actions>
        <slot name="actions">
          <slot name="action-before" />
          <MTooltip>
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshDeployment([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <MButton
            v-if="remoteDeployment.remoteDeployStage === 'draft'"
            id="publish-deployment-btn"
            @click="handlePublishDeployment"
          >
            {{ t('publish_deployment') }}
          </MButton>
          <ActionMenu
            :remote-deployment="remoteDeployment"
            :module-name="moduleName"
            :disabled="disabled"
            :update-api="update"
            @archive="handleArchive"
            @update="update"
            @refresh="refreshDeployment"
          />
          <slot name="action-after" />
        </slot>
      </template>
    </RemoteDeploymentDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
    <ConfirmPublishDeploymentModal
      v-if="showConfirmPublishDeploymentModal"
      @confirm="confirmPublish"
      @hide="showConfirmPublishDeploymentModal = false"
    >
      <template #message>
        {{ __t('you_want_to_publish_deployement') }}
      </template>
    </ConfirmPublishDeploymentModal>
  </FlotoContentLoader>
</template>

<script setup>
import { defineAsyncComponent, ref, computed, watch, onMounted, useAttrs } from 'vue'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { useAuthComputed } from '@/state/auth/helpers'
import { useI18n } from '@/composables/useI18n'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import datetime from '@/filters/datetime'
import { useDeploymentPolicyComputed } from '@/state/deployment-policy/helpers'
import { remoteDeployStageOptions, remoteDeployStageColor } from '../helpers/options-map'
import { getApi, updateApi, deleteApi } from '../remote-deployment-api'
import ActionMenu from './action-menu.vue'
import RemoteDeploymentDetailV2 from './detail/detail-v2.vue'
const EndpointTab = defineAsyncComponent(() => import('./endpoint-tab.vue'))
const PatchTab = defineAsyncComponent(() => import('./patch-tab.vue'))
const PackageTab = defineAsyncComponent(() => import('./package-tab.vue'))
const RegistryTab = defineAsyncComponent(() => import('./registry-tab.vue'))
const RemoteDeploymentInstallationTab = defineAsyncComponent(
  () => import('./remote-deployment-installation-tab.vue')
)
import ConfirmPublishDeploymentModal from './confirm-publish-deployment-modal.vue'
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
import constants from '@/constants'
const AnalyticsTab = defineAsyncComponent(() => import('./analytics-tab/analytics-tab.vue'))
// Component name
defineOptions({
  name: 'RemoteDeploymentDetail',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  useTransition: { type: Boolean, default: false },
  resourceId: { type: [String, Number], required: true },
  onChange: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  // false when rendered inside the shared list+detail split panel (see
  // panel-modules-registry.js / DetailPane) — that shell already provides its
  // own tab strip with a close action, so the page-level back button would be
  // redundant/conflicting there.
  isPage: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['delete'])

// Composables
const router = useRouter()
const { getModuleRoute } = useModulesStore()
const attrs = useAttrs()
const { t, tc, __t } = useI18n()
const { ...authComputed } = useAuthComputed()

// Reactive data
const remoteDeployment = ref({})
const showConfirmPublishDeploymentModal = ref(false)
const activeTabKey = ref('analytics_details')
/** Bump to force the active tab body to remount and refetch. */
const tabRenderKey = ref(0)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])

// Labels this record's split-view tab and fills its hover card with stage,
// policy and install-after. Without it the panel opens before any fetch
// resolves and the tab keeps its loading shimmer forever.
const STAGE_LABEL = Object.fromEntries(remoteDeployStageOptions().map((o) => [o.key, o.text]))
const STAGE_COLOR = remoteDeployStageColor()
const { deploymentPolicyOptions } = useDeploymentPolicyComputed()
function mapPanelTabInfo(r) {
  const policy = (
    (deploymentPolicyOptions.value || []).find((o) => o.key === r.deploymentPolicyId) || {}
  ).text
  return {
    meta: {
      entries: [
        r.remoteDeployStage && {
          key: 'stage',
          label: STAGE_LABEL[r.remoteDeployStage] || r.remoteDeployStage,
          color: STAGE_COLOR[r.remoteDeployStage],
        },
        policy && { key: 'policy', prefix: t('policy'), label: policy },
        r.installAfterTime && {
          key: 'install_after',
          prefix: t('install_after'),
          label: datetime(r.installAfterTime),
        },
      ].filter(Boolean),
    },
  }
}

usePanelTabInfo(() => props.moduleName, remoteDeployment, mapPanelTabInfo)

// Computed properties
const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

// Methods
// Filled before the tab list is built so a tab's own props can name its peers.
const visibleTabIds = ref([])

const setTabs = () => {
  visibleTabIds.value = [
    'analytics_details',
    'endpoint',
    ...(props.moduleName === constants.PATCH_REMOTE_DEPLOYMENT ? ['patches'] : []),
    ...(props.moduleName === constants.PACKAGES_REMOTE_DEPLOYMENT ? ['packages'] : []),
    ...(props.moduleName === constants.REGISTRY_REMOTE_DEPLOYMENT ? ['registry'] : []),
    ...(remoteDeployment.value.remoteDeployStage !== 'draft' ? ['installation'] : []),
    'activity',
  ]

  let tabs = [
    {
      id: 'analytics_details',
      // "Overview" / "Deployment", as the prototype and the patch module's own
      // tab strip name them.
      name: t('overview'),
      component: AnalyticsTab,
      // Lets the overview drop any snapshot card whose tab isn't in the strip
      // — a "View more" that goes nowhere is a dead end.
      componentProps: { visibleTabIds: visibleTabIds.value },
    },

    {
      id: 'endpoint',
      name: tc('endpoint'),
      component: EndpointTab,
    },
    ...(props.moduleName === constants.PATCH_REMOTE_DEPLOYMENT
      ? [
          {
            id: 'patches',
            name: tc('patch', 2),
            component: PatchTab,
          },
        ]
      : []),
    ...(props.moduleName === constants.PACKAGES_REMOTE_DEPLOYMENT
      ? [
          {
            id: 'packages',
            name: tc('package', 2),
            component: PackageTab,
          },
        ]
      : []),
    ...(props.moduleName === constants.REGISTRY_REMOTE_DEPLOYMENT
      ? [
          {
            id: 'registry',
            name: tc('registry'),
            component: RegistryTab,
          },
        ]
      : []),
    ...(remoteDeployment.value.remoteDeployStage !== 'draft'
      ? [
          {
            id: 'installation',
            name: t('deployment'),
            component: RemoteDeploymentInstallationTab,
          },
        ]
      : []),
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
      componentProps: {
        moduleName: constants.REMOTE_DEPLOYMENT,
      },
    },
  ]
  allowedTabs.value = Object.freeze(tabs)
}

const getRemoteDeployment = async () => {
  loading.value = true
  remoteDeployment.value = {}
  try {
    const data = await getApi(props.resourceId, props.moduleName)
    loading.value = false
    remoteDeployment.value = data
    setTabs()
    return data
  } catch (e) {
    error.value = e
    loading.value = false
    router.replace(getModuleRoute('remote-deployment'))
  }
}

const refreshDeployment = async (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  try {
    const data = await getApi(props.resourceId, props.moduleName)
    remoteDeployment.value = data
    if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
      tabRenderKey.value = tabRenderKey.value + 1
    }
    return data
  } catch (err) {
    console.error('Failed to refresh deployment:', err)
  } finally {
    if (showLoader) loading.value = false
  }
}

const handlePublishDeployment = () => {
  update({ remoteDeployStage: 'ready_to_deploy' })
}

const confirmPublish = (change) => {
  showConfirmPublishDeploymentModal.value = false
  return update(change, true)
}

const update = async (change, forceUpdate = false) => {
  if (Object.keys(change).length) {
    if (
      forceUpdate !== true &&
      'remoteDeployStage' in change &&
      change.remoteDeployStage === 'ready_to_deploy'
    ) {
      showConfirmPublishDeploymentModal.value = true
      return Promise.resolve()
    }
    try {
      const data = await updateApi(
        {
          id: remoteDeployment.value.id,
          type: remoteDeployment.value.type,
          ...change,
        },
        props.moduleName
      )
      remoteDeployment.value = { ...remoteDeployment.value, ...data }
      if (props.onChange) {
        props.onChange(data)
      }
      return data
    } catch (err) {
      console.error('Failed to update deployment:', err)
      throw err
    }
  }
  return refreshDeployment()
}

const handleArchive = async () => {
  try {
    await deleteApi(remoteDeployment.value.id, props.moduleName)
    emit('delete')
  } catch (err) {
    console.error('Failed to archive deployment:', err)
  }
}

// Watchers
watch(() => props.resourceId, getRemoteDeployment, { immediate: true })
// Publish (update) and Refresh change the stage without going through getRemoteDeployment, which
// sets tabs itself; skipping transitions to/from undefined avoids rebuilding tabs mid-load.
watch(
  () => remoteDeployment.value.remoteDeployStage,
  (stage, oldStage) => {
    if (stage && oldStage) setTabs()
  }
)

// Lifecycle
onMounted(() => {
  getRemoteDeployment()
})
</script>
