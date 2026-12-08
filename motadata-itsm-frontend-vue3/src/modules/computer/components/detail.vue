<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
  >
    <ComputerDetailV2
      v-if="computer.id"
      :disabled="disabled"
      :resource="computer"
      :module-name="moduleName"
      :update-api="update"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabRenderKey"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @refresh="refreshComputer"
    >
      <template #before-title>
        <FlotoBackButton v-if="isPage" :to="listRoute()" class="text-neutral-light mr-2 mt-1" />
        <span v-else><slot /></span>
      </template>

      <template #actions>
        <slot name="actions">
          <slot name="action-before" />
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshComputer([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <!--
            TFS-40006 — Unified "Scan Now" button (REQ-SCN-001_001).
            Replaces the legacy patch/vuln dropdown. Backend inspects
            active license and dispatches patch and/or vuln scans.
            Disabled when either scan is already IN_PROGRESS.
          -->
          <MTooltip v-if="hasPatchLicense || hasVulnLicense" placement="top">
            <template #trigger>
              <MButton
                variant="primary"
                :disabled="isScanInProgress || scanSubmitting"
                :loading="scanSubmitting"
                @click="onScanNow"
              >
                {{ t('scan_now') }}
              </MButton>
            </template>
            <span v-if="isScanInProgress">
              {{ t('scan_already_in_progress') }}
            </span>
            <span v-else>
              {{ t('scan_now') }}
            </span>
          </MTooltip>
          <ActionMenu
            :computer="computer"
            :module-name="moduleName"
            :disabled="disabled"
            :update-api="update"
            :has-patch-license="hasPatchLicense"
            :has-vuln-license="hasVulnLicense"
            @archive="handleArchive"
            @update="update"
            @refresh="refreshComputer"
            @remove="handleRemoveComputer"
          />
          <slot name="action-after" />
        </slot>
      </template>
    </ComputerDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error?.response && error.response.status === 403"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@constants'
import { getApi, updateApi, scanNowUnifiedApi } from '../computer-api'
import { deleteComputerApi } from '@modules/patch-management/patch-management-api.js'
import ComputerDetailV2 from './detail/detail-v2.vue'
import ActionMenu from './action-menu.vue'
import OverviewTab from './overview-tab.vue'
const InstallationTab = defineAsyncComponent(() => import('./computer-installation-tab.vue'))
const PatchTab = defineAsyncComponent(() => import('./patch-tab.vue'))
const VulnerabilitiesTab = defineAsyncComponent(() => import('./vulnerabilities-tab.vue'))
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
import { useI18n } from '@/composables/useI18n'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import { getIcon } from '../../../utils/get-icon'

defineOptions({ name: 'ComputerDetail' })

const props = defineProps({
  moduleName: { type: String, required: true },
  useTransition: { type: Boolean, default: false },
  resourceId: { type: [String, Number], required: true },
  // Defaults to moduleName: the two carry the same value at every call site
  // (the route is /computer/:configType, and the panel registry reads that same
  // param AS the moduleName), and DetailPane passes only moduleName.
  configType: { type: String, default: undefined },
  onChange: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  // false when rendered inside the shared list+detail split panel (see
  // panel-modules-registry.js / DetailPane) — that shell already provides its
  // own tab strip with a close action, so the page-level back button would be
  // redundant/conflicting there.
  isPage: { type: Boolean, default: true },
})

const emit = defineEmits(['delete'])
const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()
const { availableModules } = useLicenseComputed()

const computer = ref({})

// Labels this record's split-view tab and fills its hover card. Without it
// the panel opens before any fetch resolves and the tab keeps its loading
// shimmer forever, because the router guard has only an id to go on.
function mapPanelTabInfo(r) {
  return {
    subject: r.hostName || null,
    meta: {
      entries: [
        {
          key: 'agent',
          label: r.active ? t('agent_online') : t('agent_offline'),
          color: r.active ? 'var(--secondary-green)' : 'var(--secondary-yellow)',
        },
        r.ipAddress && { key: 'ip', prefix: t('ip_address'), label: r.ipAddress },
        r.osName && { key: 'os', prefix: t('os'), label: r.osName },
      ].filter(Boolean),
    },
  }
}

usePanelTabInfo(() => props.moduleName, computer, mapPanelTabInfo)
const activeTabKey = ref(null)
/** Bump to force the active tab body to remount and refetch. */
const tabRenderKey = ref(0)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])

const hasPatchLicense = computed(() => {
  const modules = availableModules.value || []
  return modules.includes(Constants.PATCH)
})

const hasVulnLicense = computed(() => {
  const modules = availableModules.value || []
  return modules.includes(Constants.VULN)
})

// The computer list route is /computer/:configType, so resolving it by name
// alone throws; hosts outside the computer module pass their own backLink.
// Falling back to moduleName keeps this resolvable in the split panel, where
// DetailPane supplies moduleName but no configType.
function listRoute() {
  return (
    props.backLink ||
    modulesStore.getModuleRoute('computer', '', {
      params: { configType: props.configType || props.moduleName },
    })
  )
}

const tabComponent = computed(
  () => (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
)
const tabComponentProps = computed(
  () => (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
)

// Filled before the tab list is built so the Overview's cards can name their peers.
const visibleTabIds = ref([])

function setTabs() {
  // Improvement 41674 — Vulnerability module supports Windows endpoints only.
  // Hide the tab on Linux/Mac so users don't land on an empty view.
  const isWindowsEndpoint = String(computer.value.platform || '').toLowerCase() === 'windows'
  const showVulnerabilities = hasVulnLicense.value && isWindowsEndpoint

  visibleTabIds.value = [
    'overview',
    ...(showVulnerabilities ? ['vulnerabilities'] : []),
    ...(hasPatchLicense.value ? ['patches', 'deployment'] : []),
    ...(hasPatchLicense.value || hasVulnLicense.value ? ['activity'] : []),
  ]

  const tabs = [
    {
      id: 'overview',
      name: tc('overview'),
      component: OverviewTab,
      componentProps: { visibleTabIds: visibleTabIds.value },
    },
  ]

  // No componentProps on the list tabs: the shell already binds the LIVE
  // resource/resourceId, so the scan-status poller's refreshes reach them.
  if (showVulnerabilities) {
    tabs.push({
      id: 'vulnerabilities',
      icon: getIcon('vulnerabilities'),
      name: t('vulnerability', 2),
      component: VulnerabilitiesTab,
    })
  }

  if (hasPatchLicense.value) {
    tabs.push({
      id: 'patches',
      icon: getIcon('patches'),
      name: t('patch', 2),
      component: PatchTab,
    })

    tabs.push({
      id: 'deployment',
      name: t('deployment'),
      component: InstallationTab,
    })
  }

  // TFS-40006 — Audit Trail (REQ-SCN-001_003). Visible to anyone who can
  // see this computer detail page; the backend search endpoint enforces
  // its own permission checks (multi-tenant CallContext).
  if (hasPatchLicense.value || hasVulnLicense.value) {
    tabs.push({
      id: 'activity',
      name: t('audit_trail'),
      component: AuditContainer,
      componentProps: {
        moduleName: Constants.VULN_ENDPOINT_SCOPE,
      },
    })
  }

  allowedTabs.value = Object.freeze(tabs)

  // Set default active tab
  if (!activeTabKey.value || !tabs.find((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = tabs.length > 0 ? tabs[0].id : null
  }
}

function getPatch() {
  loading.value = true
  computer.value = {}
  return getApi(props.resourceId)
    .then((data) => {
      loading.value = false
      computer.value = data
      setTabs()
      return data
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace(listRoute())
    })
}

function refreshComputer(reRenderTabs = undefined, showLoader = false) {
  if (showLoader) loading.value = true
  return getApi(props.resourceId)
    .then((data) => {
      computer.value = data
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabRenderKey.value = tabRenderKey.value + 1
      }
      return data
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

function update(change, forceUpdate = false) {
  if (change && Object.keys(change).length) {
    return updateApi({
      id: computer.value.id,
      type: computer.value.type,
      ...change,
    }).then((data) => {
      computer.value = { ...computer.value, ...data }
      if (props.onChange) props.onChange(data)
      return data
    })
  }
  return refreshComputer()
}

function handleArchive() {
  emit('delete')
}

// TFS-40006 — Unified scan trigger (REQ-SCN-001_001).
// Replaces the legacy patch/vuln dropdown + confirm-modal flow.
// Backend inspects active license and dispatches patch and/or vuln
// scans accordingly. UI never sees which scan(s) ran.
const scanSubmitting = ref(false)

const isScanInProgress = computed(() => {
  const c = computer.value || {}
  return c.patchScanStatus === 'IN_PROGRESS' || c.vulnScanStatus === 'IN_PROGRESS'
})

async function onScanNow() {
  if (isScanInProgress.value || scanSubmitting.value) return
  scanSubmitting.value = true
  try {
    await scanNowUnifiedApi(computer.value.id)
    // Optimistic refresh — backend has already flipped scan-status to IN_PROGRESS.
    await refreshComputer()
  } catch {
    // Error toast surfaced by the api wrapper using the backend userMessage.
  } finally {
    scanSubmitting.value = false
  }
}

// TFS-40006 — Detail-page-only polling for scan-status updates.
// 10s while any scan IN_PROGRESS (PDF NFR), 30s otherwise (scalability).
const pollHandle = ref(null)
function clearPoll() {
  if (pollHandle.value) {
    clearTimeout(pollHandle.value)
    pollHandle.value = null
  }
}
function schedulePoll() {
  clearPoll()
  const intervalMs = isScanInProgress.value ? 10000 : 30000
  pollHandle.value = setTimeout(async () => {
    try {
      await refreshComputer()
    } finally {
      schedulePoll()
    }
  }, intervalMs)
}

onMounted(() => {
  schedulePoll()
})

onUnmounted(() => {
  clearPoll()
})

// Reschedule polling whenever scan-status flips so the interval reactively
// switches between 10s (IN_PROGRESS) and 30s (idle).
watch(isScanInProgress, () => {
  if (pollHandle.value) schedulePoll()
})

function handleRemoveComputer() {
  const ids = [computer.value.id]
  return deleteComputerApi(ids).then(() => router.push(listRoute()))
}

watch(
  () => props.resourceId,
  () => {
    getPatch()
  },
  { immediate: true }
)
</script>
