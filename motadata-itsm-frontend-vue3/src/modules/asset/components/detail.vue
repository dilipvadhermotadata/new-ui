<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading && !isApproval"
    skeleton="detail-v2"
    :skeleton-props="{ description: true }"
  >
    <DetailV2
      v-if="asset.id"
      ref="detailViewRef"
      v-model:active-tab-key="activeTabKey"
      :disabled="isDisabled"
      :resource="asset"
      :is-approval="isApproval"
      :approval="approval"
      :eosl-data="eoslInsightData"
      :module-name="moduleName"
      :update-api="update"
      :single-field-rules-state-fn="singleFieldRulesStateFn"
      :tabs="visibleTabs"
      :get-tab-icon="getTabIcon"
      :pending-approval-count="(getApprovalStatusData || []).length"
      v-bind="{ ...attrs }"
      @edit-property-tab="handleShowEditFormModalTab"
      @relation-added="handleRelationAddedFromHeader"
    >
      <!-- Inside the split panel closing the tab already reveals the list, and
           the ticket detail hides its own back button there too. -->
      <template #before-title="{ inPanel }">
        <FlotoBackButton
          v-if="!inPanel && isPage"
          :to="
            backLink ||
            getModuleRoute('asset', '', {
              params: { assetType: moduleName },
            })
          "
          class="text-neutral-light mx-2 mt-1"
        />
      </template>
      <template #codes>
        <BarcodeRenderer
          v-if="asset.barCode && moduleName !== constants.CMDB"
          :key="asset.barCode"
          icon-trigger
          :barcode="asset.barCode"
          :update-api="update"
          :module-name="moduleName"
          :asset="asset"
          :disabled="isDisabled"
          @refresh="refreshTicket"
        />
        <QrCodeRenderer
          v-if="moduleName !== constants.CMDB"
          :asset="asset"
          :module-name="moduleName"
          :disabled="isDisabled"
        />
      </template>
      <template #title-extra>
        <slot name="title-extra" />
      </template>
      <template #actions>
        <slot name="actions">
          <!-- Not rendered when disabled: the button's own `invisible` fallback
               still holds a slot in the row and still shows this tooltip. -->
          <MTooltip v-if="moduleName === constants.ASSET_SOFTWARE && !isDisabled" placement="left">
            <template #trigger>
              <div>
                <ComplinceNotificationBtn :disabled="isDisabled" :asset="asset" @update="update" />
              </div>
            </template>
            {{ __t('installation_notification') }}
          </MTooltip>
          <QuantityNotificationBtn
            v-if="moduleName === constants.ASSET_CONSUMABLE && !isDisabled"
            :disabled="isDisabled"
            :asset="asset"
            :update-api="update"
          />
          <PendingApprovalAlert
            v-if="(getApprovalStatusData || []).length"
            :asset="asset"
            :module-name="moduleName"
            :items="getApprovalStatusData"
          />
          <slot name="action-before" />
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshTicket([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <ActionMenu
            :asset="asset"
            :module-name="moduleName"
            :disabled="isDisabled"
            :update-api="update"
            :asset-config-info="assetConfigInfo"
            @archive="handleArchiveTicket"
            @variance-detection="handleVarianceDetection"
            @update="update"
            @refresh="refreshPage"
            @approval-changed="refreshTicket(['approval'])"
          />
          <slot name="action-after" />
        </slot>
      </template>
      <!-- my-approval renders its own approval-scoped tab strip through the
           default slot; without one, the shell keeps its built-in tabs. -->
      <template v-if="isApproval && $slots.default" #tabs="tabsSlot">
        <slot v-if="!isAdditionalInfoExpanded" :ticket="asset" v-bind="tabsSlot" />
      </template>
      <!-- Tab bar now lives in the V2 shell; this slot is only the tab body. -->
      <slot v-if="!isAdditionalInfoExpanded" :ticket="asset">
        <div :key="tabsRerenderCount" class="flex flex-1 min-h-0">
          <!-- min-w-0: a row flex item defaults to its content's min width, so a
               wide table tab would widen the whole column and scroll the tab bar. -->
          <component
            :is="tabComponent"
            class="min-w-0"
            :disabled="
              isDisabled || (tabComponentProps.alwaysEditable ? false : tabComponentProps.disabled)
            "
            :resource-id="asset.id"
            :module-name="tabComponentProps.moduleName ? tabComponentProps.moduleName : moduleName"
            :resource="asset"
            v-bind="tabComponentProps"
            :update-api="update"
            :single-field-rules-state-fn="singleFieldRulesStateFn"
            @relation-added="handleRelationCount"
            @relation-removed="handleRelationRemoved"
            @refresh="refreshTicket"
            @refresh-page="refreshPage"
            @navigate-tab="handleNavigateTab"
            @property-group-loaded="handlePropertyGroupLoaded"
            @edit-property-tab="handleShowEditFormModalTab"
          />
        </div>
      </slot>
    </DetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
    <AssetFormEditModal
      v-if="formRulesContext.showEditFormModal"
      :un-touched-resource="asset"
      :asset-model="assetConfigInfo.model"
      :module-name="moduleName"
      :resource="
        formRulesContext.showEditFormModal
          ? { ...asset, ...formRulesContext.updatedResource }
          : asset
      "
      :open="formRulesContext.showEditFormModal"
      :submit-fn="handleSubmitEditFormFn"
      @cancel="handleCancel"
    />
  </FlotoContentLoader>
</template>

<script setup>
import {
  ref,
  computed,
  watch,
  nextTick,
  useAttrs,
  inject,
  onMounted,
  onActivated,
  onBeforeUnmount,
  provide,
  defineAsyncComponent,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useOpenPanels } from '@/composables/useOpenPanels'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const NoteContainer = defineAsyncComponent(() => import('@components/notes/notes-container.vue'))
import TaskContainer from '@components/task/task-container.vue'
import RelationContainer from '@components/relation/relation-container.vue'
import { getAssetTypeConfigInfoApi } from '@modules/asset-management/api/asset-type-api'
const ApprovalContainer = defineAsyncComponent(
  () => import('@components/approval/approval-container.vue')
)
import { getResourceApprovalsApi } from '@components/approval/approval-api'
import { getApprovalResourceDetailApi } from '@modules/my-approval/my-approval-api'
import { getRelationCountApi } from '@components/relation/relation-api'
import { findValuePathWithItems, findValueObject } from '@data/recursive'
import { useStatusComputed } from '@/state/status/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useSoftwareTypeComputed } from '@/state/software-type/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import {
  getApi,
  updateApi,
  deleteAssetApi,
  getUsedByOrLocationApi,
  getPropertyGroupApi,
  varianceDetectionManuallyApi,
} from '../asset-api'
import ActionMenu from './action-menu.vue'
import DetailV2 from './detail/detail-v2.vue'
const ComponentContainer = defineAsyncComponent(() => import('./property/component-container.vue'))
const ComponentTab = defineAsyncComponent(() => import('./property/component-tab.vue'))
const VirtualMachineTab = defineAsyncComponent(() => import('./property/virtual-machine-tab.vue'))
const BarcodeRenderer = defineAsyncComponent(() => import('./barcode/barcode-renderer.vue'))
import QrCodeRenderer from './qr-code-renderer.vue'
const ConsolidateSoftwareTab = defineAsyncComponent(() => import('./consolidate-software-tab.vue'))
const InstallationTab = defineAsyncComponent(() => import('./installation-tab.vue'))
const UninstallationTab = defineAsyncComponent(() => import('./uninstallation-tab.vue'))
const SoftwareLicenseTab = defineAsyncComponent(() => import('./software-license-tab.vue'))
const RDPRecordingTab = defineAsyncComponent(() => import('./rdp-recording-tab.vue'))
const GeolocationCard = defineAsyncComponent(() => import('./overview/geolocation-card.vue'))
import ComplinceNotificationBtn from './complince-notification-btn.vue'
import QuantityNotificationBtn from './quantity-notification-btn.vue'
import {
  SOFTWARE_COMPONENT,
  MOBILE_APPLICATION_COMPONENT,
  PROCESS_COMPONENT,
  COMPUTER_PROPERTY_GROUP,
} from '../helpers/asset'
import { getAssetTypeSystemName } from '../helpers/asset-type'
import { usePageContext } from '@/components/ai-chatbot'
import { useLicenseComputed } from '@/state/license/helpers'
import History, { ASSET_HISTORY_TYPE_KEY } from './history/history.vue'
import OverviewTab from './overview/overview-tab.vue'
const SnmpCustomPorpertyTab = defineAsyncComponent(
  () => import('./snmp-custom-property/snmp-custom-property-tab.vue')
)
const AssetRelationshipTab = defineAsyncComponent(() => import('./relationship/relationship.vue'))
const FinancialTab = defineAsyncComponent(() => import('./financial/financial-tab.vue'))
const BaselineTab = defineAsyncComponent(() => import('./baseline/baseline-tab.vue'))
const SoftwareMeterTab = defineAsyncComponent(
  () => import('./software-meter-tab/software-meter-tab.vue')
)
import QuantityAllocationTab from './quantity-allocation-tab.vue'
import PendingApprovalAlert from '../components/action-menu-items/pending-approval-alert.vue'
const RelatedEntitiesContainer = defineAsyncComponent(
  () => import('./related-entities/related-entities-container.vue')
)
const RelatedClustersContainer = defineAsyncComponent(
  () => import('./related-clusters/related-clusters-container.vue')
)
import { executionTypeMap, eventTypeMap, formRulesSupportedModules } from '@data/form-rules'
import { getIcon } from '@utils/get-icon'
import { useI18n } from '@/composables/useI18n'
import { useTaskPermissions } from '@/composables/useTaskPermission'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import { useFormMethods } from '@/state/form/helpers'
import AssetFormEditModal from './asset-form-edit-modal.vue'
const EoslInsightTab = defineAsyncComponent(() => import('./eosl-insight-tab.vue'))
const VulnerabilitiesTab = defineAsyncComponent(
  () => import('@/modules/vulnerability-endpoint-scope/components/vulnerabilities-tab.vue')
)
defineOptions({
  name: 'AssetDetailView',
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
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  // false when my-approval renders this asset inside its own split-panel tab.
  isPage: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['resource', 'delete', 'tabs-change'])

// Composables
const route = useRoute()
const router = useRouter()
const attrs = useAttrs()
const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModulesStore()
const { canViewTask } = useTaskPermissions()
const formMethods = useFormMethods()
const { consumePendingPanelTab } = useOpenPanels()

// Store getters
const licenseComputed = useLicenseComputed()
const authComputed = useAuthComputed()
const assetTypeComputed = useAssetTypeComputed()
const ciTypeComputed = useCiTypeComputed()
const preferenceComputed = usePreferenceComputed()
const softwareTypeComputed = useSoftwareTypeComputed()
const customRulesComputed = useCustomRulesComputed()

const { availableModules } = licenseComputed
const { isPortalLogin } = authComputed
const { assetTypes } = assetTypeComputed
const { ciTypes } = ciTypeComputed
const { tenantPrefrences, myAllowedModules } = preferenceComputed
const { softwareTypeOptions } = softwareTypeComputed

// Injections
const formRulesContext = inject('formRulesContext', {
  fieldRulesState: {},
  isFormRuleQualified: () => {},
  applyFormRules: () => {},
  showEditFormModal: false,
  updatedResource: {},
  handleHideEditFormModal: () => {},
  setInitState: () => {},
})

// Refs
const detailViewRef = ref(null)

// Reactive data
const asset = ref({})

// Labels the split-view tab and fills its hover card with status, managing
// technician and type. CIs carry their display id/name in ciName/ciDisplayName,
// not name/displayName, and their status and type under ci-prefixed ids.
const { assetStatus, cmdbStatus } = useStatusComputed()
const { technician } = useTechnicianComputed()
function mapPanelTabInfo(r) {
  const isCi = props.moduleName === constants.CMDB
  const statusList = (isCi ? cmdbStatus.value : assetStatus.value) || []
  const status = statusList.find((s) => s.key === (isCi ? r.ciStatusId : r.statusId))
  const entries = []
  if (status?.text) entries.push({ key: 'status', label: status.text, color: status.color })
  // Unassigned is a state worth showing; a technician whose name has not
  // loaded yet is not, so that case waits for the list to land.
  if (!r.managedById) entries.push({ key: 'managed_by', label: t('unassigned'), user: true })
  else {
    const managedBy = technician.value(r.managedById)?.name
    if (managedBy) entries.push({ key: 'managed_by', label: managedBy, user: true })
  }
  const type = isCi
    ? findValueObject(ciTypes.value || [], r.ciTypeId)
    : findValueObject(assetTypes.value || [], r.assetTypeId)
  if (type?.name) entries.push({ key: 'type', prefix: t('type'), label: type.name })
  return {
    name: isCi ? r.ciName : r.name,
    subject: (isCi ? r.ciDisplayName : r.displayName) || null,
    meta: { entries },
  }
}

usePanelTabInfo(() => props.moduleName, asset, mapPanelTabInfo)

const activeTabKey = ref(route.query.activeTab || 'overview')
// Consumed (and cleared) by the History tab when it mounts.
const requestedHistoryType = ref(null)
provide(ASSET_HISTORY_TYPE_KEY, requestedHistoryType)
const tabsRerenderCount = ref(1)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
const assetConfigInfo = ref({})
// Raw `/relation/getcount` payload (e.g. { request: 5, problem: 2, change: 1 }).
// Owned here so RelationContainer can read it via prop without re-fetching.
const relationCountByModule = ref({})
const relationCount = computed(() =>
  Object.values(relationCountByModule.value || {}).reduce(
    (sum, value) => sum + (Number(value) || 0),
    0
  )
)
const getApprovalStatusData = ref([])
// The asset's own approval records, which is what the Approvals tab lists.
// getApprovalStatusData above is a different thing: used-by allocations waiting
// on an approver, which feed PendingApprovalAlert.
const pendingApprovalCount = ref(0)
const isAdditionalInfoExpanded = ref(false)
const eoslInsightData = ref(null)
const eoslLoading = ref(false)

// Computed properties
const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(constants.CMDB) >= 0
})

const hasVulnerabilityModule = computed(() => {
  return (availableModules.value || []).indexOf(constants.VULN) >= 0
})

const isDisabled = computed(() => {
  return props.disabled || asset.value.archived
})

// Notes moved into the V2 sidebar's own panel, so the tab would be a duplicate
// surface onto the same NoteContainer.
const visibleTabs = computed(() => allowedTabs.value.filter((t) => !t.disabled && t.id !== 'note'))

const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

const isProhibited = computed(() => {
  const prohibitedType = softwareTypeOptions.value.find((l) => l.systemName === 'Prohibited')
  if (prohibitedType && prohibitedType.id === asset.value.swTypeId) {
    return true
  }
  return false
})

const isGeolocationSupported = computed(() => {
  if (
    props.moduleName !== constants.CMDB &&
    assetConfigInfo.value.geoLocationSupported &&
    myAllowedModules.value.indexOf('asset.can_view_geo_location') >= 0
  ) {
    return true
  }
  return false
})

const shouldShowEoslTab = computed(() => {
  if (props.moduleName !== constants.ASSET_SOFTWARE) return false

  const releaseId = eoslInsightData.value?.releaseId
  if (releaseId == null) return false

  const num = Number(releaseId)

  return Number.isNaN(num) ? !!releaseId : num !== 0
})

const fieldRulesState = computed(() => {
  return formRulesContext.fieldRulesState || {}
})

const isFormRulesAvailable = computed(() => {
  if (
    formRulesSupportedModules.indexOf(constants.ASSET) >= 0 &&
    formRulesContext.hasAssetFormRules
  ) {
    return true
  }
  return false
})

// Methods
const applyFormRules = () => {
  if (
    formRulesContext.isFormRuleQualified({
      executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
      userTypes: 'all_users',
      eventType: eventTypeMap['load'],
    })
  ) {
    return formRulesContext.applyFormRules(
      { ...asset.value },
      { viewOnlyMode: true },
      {
        executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
        userTypes: 'all_users',
        eventType: eventTypeMap['load'],
      }
    )
  }
  return Promise.resolve()
}

const getRelationModuleCount = () => {
  return getRelationCountApi(props.moduleName, props.resourceId).then((data) => {
    relationCountByModule.value = data || {}
    setTabs(assetConfigInfo.value)
  })
}

// Counted from the same endpoint the Approvals tab reads, so the badge and the
// Overview counter cannot disagree with the list. setTabs re-snapshots the tab
// descriptors, which is how the relation count reaches them too.
const getPendingApprovalCount = () =>
  getResourceApprovalsApi(props.moduleName, props.resourceId)
    .then((data) => {
      pendingApprovalCount.value = (data.items || []).filter(
        (approval) => approval.status === 'pending'
      ).length
    })
    .catch(() => {
      pendingApprovalCount.value = 0
    })
    .finally(() => {
      setTabs(assetConfigInfo.value)
    })

const getUsedByOrLocation = (limit, offset) => {
  const filter = {
    type: 'used_by',
    ids: parseInt(props.resourceId),
    approvalStatus: 'pending',
  }
  if (props.moduleName === constants.CMDB || props.moduleName === constants.ASSET_HARDWARE) {
    filter.moduleNames = [
      ...(hasCmdbModule.value ? [constants.CMDB] : []),
      ...(hasAssetModule.value ? [constants.ASSET_HARDWARE] : []),
    ]
  } else {
    filter.moduleName = props.moduleName
  }
  return getUsedByOrLocationApi(filter, limit, offset)
    .then((data) => {
      getApprovalStatusData.value = data.items.map((i) => i.value)
    })
    .catch((error) => {
      console.error('Error fetching approval status:', error)
      getApprovalStatusData.value = []
    })
}

// Extract EOSL data from property group list
const extractEoslDataFromPropertyGroup = (propertyGroupList) => {
  if (props.moduleName !== constants.ASSET_SOFTWARE) {
    return null
  }

  // Find EoslPropertyGroupRest data
  const eoslPropertyGroup = propertyGroupList.find(
    (group) => group.type === 'EoslPropertyGroupRest'
  )

  if (eoslPropertyGroup) {
    return eoslPropertyGroup
  }
  return null
}

// Handle property group loaded event from PropertyContainer
const handlePropertyGroupLoaded = (propertyGroupList) => {
  const eoslData = extractEoslDataFromPropertyGroup(propertyGroupList)
  eoslInsightData.value = eoslData
  // Update tabs after EOSL data is loaded
  setTabs(assetConfigInfo.value)
}

const handleRelationCount = () => {
  getRelationModuleCount()
}

// Adding from the header: land the user on the result. The tab is hidden while
// the count is zero, so this has to wait for the refetch that rebuilds the tab
// list before switching to it.
const handleRelationAddedFromHeader = () => {
  return getRelationModuleCount().then(() => {
    if (!visibleTabs.value.some((t) => t.id === 'linked_events')) return
    activeTabKey.value = 'linked_events'
    // Remounts the tab body too — if the user was already on Relations the line
    // above is a no-op and the list would keep its pre-add contents.
    tabsRerenderCount.value = tabsRerenderCount.value + 1
  })
}

const handleRelationRemoved = () => {
  getRelationModuleCount()
}

const getExcludedTabs = (info) => {
  const excluded = []

  if (info && !info.vmwareServer) {
    excluded.push('virtual_machine')
  }
  if (info && !info.hyperVServer) {
    excluded.push('hyper_v_server')
  }
  if (!(info.component || []).length) {
    excluded.push('hardware', 'software', 'application', 'running_process')
  }
  if ((info.component || []).length && info.component.indexOf(SOFTWARE_COMPONENT) === -1) {
    excluded.push('software')
  }
  if ((info.component || []).length && info.component.indexOf('process_component') === -1) {
    excluded.push('running_process')
  }
  if (
    (info.component || []).length &&
    info.component.indexOf(MOBILE_APPLICATION_COMPONENT) === -1
  ) {
    excluded.push('application')
  }
  if (!info.listOfRelatedEntities || info.listOfRelatedEntities.indexOf('clusters_tab') === -1) {
    excluded.push('related_clusters')
  }
  if (
    !info.listOfRelatedEntities ||
    (info.listOfRelatedEntities.indexOf('host_tab') === -1 &&
      info.listOfRelatedEntities.indexOf('storage_pool') === -1 &&
      info.listOfRelatedEntities.indexOf('virtual_machine') === -1 &&
      info.listOfRelatedEntities.indexOf('storage_container') === -1)
  ) {
    excluded.push('related_entities')
  }
  if (
    props.moduleName !== constants.CMDB &&
    !(
      (asset.value.approvalStatus && asset.value.approvalStatus !== 'pre_approved') ||
      (asset.value.checkerApprovalStatus && asset.value.checkerApprovalStatus !== 'pre_approved')
    )
  ) {
    excluded.push('approval')
  }
  if (
    props.moduleName === constants.CMDB &&
    !(asset.value.ciApprovalStatus && asset.value.ciApprovalStatus !== 'pre_approved')
  ) {
    excluded.push('approval')
  }
  if (
    [
      constants.CMDB,
      constants.ASSET_HARDWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].indexOf(props.moduleName) >= 0
  ) {
    excluded.push('consolidate_software')
  }
  if (
    [constants.ASSET_SOFTWARE, constants.ASSET_NON_IT, constants.ASSET_CONSUMABLE].indexOf(
      props.moduleName
    ) >= 0 ||
    !info.isComputerAssetType
  ) {
    excluded.push('baseline')
  }
  if (
    [
      constants.CMDB,
      constants.ASSET_HARDWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].indexOf(props.moduleName) >= 0
  ) {
    excluded.push('installation')
  }
  if (
    [
      constants.CMDB,
      constants.ASSET_HARDWARE,
      constants.ASSET_NON_IT,
      constants.ASSET_CONSUMABLE,
    ].indexOf(props.moduleName) >= 0 ||
    !tenantPrefrences.value.enableAutoUnistalltionSoftware ||
    !isProhibited.value
  ) {
    excluded.push('uninstallation')
  }
  if (info.discoveryDeviceProtocol !== 'snmp') {
    excluded.push('snmp_custom_property')
  }
  if (asset.value && !asset.value.softwareLicenseId) {
    excluded.push('software_license')
  }
  if (!asset.value.rdpRecordingExists) {
    excluded.push('remote_desktop_recording')
  }
  if ([constants.ASSET_SOFTWARE, constants.CMDB].indexOf(props.moduleName) >= 0) {
    excluded.push('financial')
  }
  if (!isGeolocationSupported.value) {
    excluded.push('geolocation')
  }
  if (props.moduleName !== constants.ASSET_SOFTWARE) {
    excluded.push('software_meter', 'eosl_insight')
  } else if (!shouldShowEoslTab.value) {
    excluded.push('eosl_insight')
  }
  if (props.moduleName === constants.ASSET_CONSUMABLE) {
    excluded.push('relationship')
  }
  if (props.moduleName !== constants.ASSET_CONSUMABLE) {
    excluded.push('consumable_property')
  }
  if (
    !(
      ((props.moduleName === constants.ASSET_HARDWARE &&
        info.isComputerAssetType &&
        asset.value.vulnCoverageEnabled) ||
        props.moduleName === constants.ASSET_SOFTWARE ||
        (props.moduleName === constants.CMDB &&
          info.isVulnSupportedCiType &&
          asset.value.vulnCoverageEnabled)) &&
      hasVulnerabilityModule.value
    )
  ) {
    excluded.push('vulnerability')
  }
  return excluded
}

const setTabs = (info) => {
  const excluded = getExcludedTabs(info)
  // Listed in the reference's display order (Overview … Software, Baseline,
  // Relationship, Approvals, Relations, Financials, History).
  const tabs = [
    {
      id: 'overview',
      name: tc('overview'),
      disabled: excluded && excluded.indexOf('overview') >= 0,
      component: OverviewTab,
      componentProps: {
        pendingApprovalCount: pendingApprovalCount.value,
        // Filled in below, once every tab's disabled state is known.
        visibleTabIds: [],
        // The property groups render inside the Overview from this list.
        assetConfigInfo: info,
        // A type without a computer property group (storage, a CI type…) must
        // not be asked for one — the request 404s and surfaces as an error toast.
        computerPropertiesSupported:
          ((info && info.property) || []).indexOf(COMPUTER_PROPERTY_GROUP) >= 0,
      },
    },
    {
      // Quantity records and allocations are two views of the same stock, so
      // they share one tab with sub-tabs (was `consumable_property` +
      // `allocation`).
      id: 'consumable_property',
      name: `${tc('quantity')} & ${tc('allocation', 2)}`,
      disabled: excluded && excluded.indexOf('consumable_property') >= 0,
      component: QuantityAllocationTab,
      componentProps: {
        resourceId: asset.value.id,
        asset: asset.value,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'hardware',
      name: tc('hardware', 2),
      disabled: excluded && excluded.indexOf('hardware') >= 0,
      component: ComponentContainer,
      componentProps: {
        assetConfigInfo: info,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'software',
      name: tc('software', 2),
      disabled: excluded && excluded.indexOf('software') >= 0,
      component: ComponentTab,
      componentProps: {
        componentType: SOFTWARE_COMPONENT,
        isCreateDisabled: !(
          (!availableModules.value || availableModules.value.indexOf(constants.ASSET) >= 0) &&
          (availableModules.value || []).indexOf(constants.ASSET) >= 0
        ),
        assetConfigInfo: info,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'application',
      name: tc('application', 2),
      disabled: excluded && excluded.indexOf('application') >= 0,
      component: ComponentTab,
      componentProps: {
        isCreateDisabled: !(
          (!availableModules.value || availableModules.value.indexOf(constants.ASSET) >= 0) &&
          (availableModules.value || []).indexOf(constants.ASSET) >= 0
        ),
        componentType: MOBILE_APPLICATION_COMPONENT,
        assetConfigInfo: info,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'virtual_machine',
      name: tc('virtual_machine', 2),
      disabled: excluded && excluded.indexOf('virtual_machine') >= 0,
      component: VirtualMachineTab,
    },
    {
      id: 'hyper_v_server',
      name: tc('virtual_machine', 2),
      disabled: excluded && excluded.indexOf('hyper_v_server') >= 0,
      component: VirtualMachineTab,
    },
    {
      id: 'related_clusters',
      name: tc('related_clusters'),
      disabled: excluded && excluded.indexOf('related_clusters') >= 0,
      component: RelatedClustersContainer,
      componentProps: {
        assetConfigInfo: info,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'related_entities',
      name: tc('related_entities'),
      disabled: excluded && excluded.indexOf('related_entities') >= 0,
      component: RelatedEntitiesContainer,
      componentProps: {
        assetConfigInfo: info,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'process_tab',
      name: tc('running_process'),
      disabled: excluded && excluded.indexOf('running_process') >= 0,
      component: ComponentTab,
      componentProps: {
        hasActions: false,
        disabled: true,
        componentType: PROCESS_COMPONENT,
        isCreateDisabled: true,
        assetConfigInfo: info,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'consolidate_software',
      name: `${t('consolidated_software')}`,
      disabled: excluded && excluded.indexOf('consolidate_software') >= 0,
      component: ConsolidateSoftwareTab,
    },
    {
      id: 'installation',
      name: tc('installation'),
      disabled: excluded && excluded.indexOf('installation') >= 0,
      component: InstallationTab,
    },
    {
      id: 'uninstallation',
      name: tc('uninstallation'),
      disabled: excluded && excluded.indexOf('uninstallation') >= 0,
      component: UninstallationTab,
    },
    {
      id: 'software_meter',
      name: tc('meter'),
      disabled: excluded && excluded.indexOf('software_meter') >= 0,
      component: SoftwareMeterTab,
    },
    {
      id: 'software_license',
      name: tc('license'),
      disabled: excluded && excluded.indexOf('software_license') >= 0,
      component: SoftwareLicenseTab,
    },
    {
      id: 'snmp_custom_property',
      name: tc('snmp_custom_property'),
      disabled: excluded && excluded.indexOf('snmp_custom_property') >= 0,
      component: SnmpCustomPorpertyTab,
    },
    {
      id: 'baseline',
      name: tc('baseline'),
      disabled: excluded && excluded.indexOf('baseline') >= 0,
      component: BaselineTab,
    },
    {
      id: 'vulnerability',
      name: tc('vulnerability', 2),
      disabled: excluded && excluded.indexOf('vulnerability') >= 0,
      component: VulnerabilitiesTab,
      componentProps: {
        resourceId: asset.value.id,
        moduleName: props.moduleName,
      },
    },
    {
      id: 'relationship',
      name: tc('relationship', 2),
      disabled: excluded && excluded.indexOf('relationship') >= 0,
      component: AssetRelationshipTab,
      componentProps: {
        moduleName: props.moduleName === constants.CMDB ? constants.CMDB : constants.ASSET,
        subModuleName: props.moduleName,
      },
    },
    {
      id: 'approval',
      name: tc('approval', 2),
      disabled: excluded && excluded.indexOf('approval') >= 0,
      component: ApprovalContainer,
    },
    {
      id: 'linked_events',
      name: tc('linked_event', 2),
      // Only once there is something to show — the V2 container hides empty
      // module chips, so at zero it would render a blank panel. Adding is
      // driven from the header's Add Relation control instead.
      disabled: relationCount.value === 0 || (excluded && excluded.indexOf('linked_events') >= 0),
      component: RelationContainer,
      componentProps: {
        moduleName: props.moduleName === constants.CMDB ? constants.CMDB : constants.ASSET,
        subModuleName: props.moduleName,
        stickySearch: true,
        offsetTop: 38,
        relationCountByModule: relationCountByModule.value,
      },
    },
    {
      id: 'financial',
      name: tc('financial', 2),
      disabled: excluded && excluded.indexOf('financial') >= 0,
      component: FinancialTab,
    },
    {
      id: 'geolocation',
      name: tc('geolocation', 2),
      disabled: excluded && excluded.indexOf('geolocation') >= 0,
      component: GeolocationCard,
    },
    {
      id: 'eosl_insight',
      name: tc('eosl_insight'),
      disabled: excluded && excluded.indexOf('eosl_insight') >= 0,
      component: EoslInsightTab,
      componentProps: {
        resourceId: asset.value.id,
        resource: asset.value,
        eoslData: eoslInsightData.value,
        loading: eoslLoading.value,
      },
    },
    {
      id: 'remote_desktop_recording',
      name: `${tc('remote_desktop_recording', 2)}`,
      disabled: excluded && excluded.indexOf('remote_desktop_recording') >= 0,
      component: RDPRecordingTab,
    },
    {
      id: 'history',
      name: tc('history'),
      component: History,
      componentProps: {
        assetConfigInfo: info,
        showBaselineHistory: excluded.indexOf('baseline') === -1,
      },
    },
    {
      id: 'note',
      name: tc('note', 2),
      component: NoteContainer,
      componentProps: {
        alwaysEditable: true,
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'task',
      name: tc('task', 2),
      // Software Asset is explicitly out of scope for Tasks (no asset_software task
      // permission family exists). Guard against the generic `task.${action}` fallback
      // in getTaskPermissionString, which would otherwise let a user holding the
      // standalone Task-module permission see a Tasks tab on Software Asset.
      disabled: props.moduleName === constants.ASSET_SOFTWARE || !canViewTask(props.moduleName),
      component: TaskContainer,
      componentProps: {
        // Encode the full intended disabled state (props.disabled + archived) so this tab
        // is correctly view-only regardless of whether the template's explicit `:disabled`
        // or the `v-bind="tabComponentProps"` spread wins precedence.
        disabled: Boolean(props.disabled || asset.value.archived),
        // ACT_011: when the parent Hardware Asset / CI is in the "Move to Stage" state
        // (inReview / ciInReview), Tasks become add/edit/status-view-only but remain
        // deletable — BE still blocks updates via validateTaskParentState but no longer
        // blocks deletion. Non-IT/Consumable assets lack these fields, so this is a no-op
        // for them.
        parentInStage: Boolean(asset.value.inReview || asset.value.ciInReview),
        isResourceArchived: Boolean(asset.value.archived),
        stickySearch: true,
        offsetTop: 38,
      },
    },
  ]
  // Overview links to the other tabs, so it needs to know which ones the user
  // can actually reach — resolvable only after every entry's `disabled` is set.
  const overviewTab = tabs.find((t) => t.id === 'overview')
  if (overviewTab) {
    overviewTab.componentProps.visibleTabIds = tabs.filter((t) => !t.disabled).map((t) => t.id)
  }
  allowedTabs.value = Object.freeze(tabs)
  // Relations disappears once its last relation is removed — don't strand the
  // shell on a tab key that no longer has a pane; land on the first tab.
  const activeGone = activeTabKey.value === 'linked_events' && relationCount.value === 0
  if (activeGone && visibleTabs.value.length) {
    activeTabKey.value = visibleTabs.value[0].id
  }
}

// Overview's cards and snapshots deep-link into the other tabs; Baseline also
// asks History to open on a specific history type.
const handleNavigateTab = (tabId, { historyType } = {}) => {
  if (visibleTabs.value.some((t) => t.id === tabId)) {
    requestedHistoryType.value = historyType || null
    activeTabKey.value = tabId
  }
}

const getAssetTypeConfigInfo = (moduleName, type, assetTypeId) => {
  return getAssetTypeConfigInfoApi(moduleName, type, assetTypeId).then((data) => {
    const d = {
      ...data,
    }
    if (props.moduleName !== constants.CMDB) {
      const assetTypePath = findValuePathWithItems(assetTypes.value, assetTypeId)
      const systemNamePath = assetTypePath.map((a) => a.systemName).filter((e) => e)
      const computerAssetTypeSystemName = getAssetTypeSystemName.computer
      d.isComputerAssetType = systemNamePath.indexOf(computerAssetTypeSystemName) >= 0
    } else {
      // For CMDB, check if ciType is desktop, laptop, or server (or their children)
      const ciTypePath = findValuePathWithItems(ciTypes.value, assetTypeId)
      const systemNamePath = ciTypePath.map((a) => a.systemName).filter((e) => e)
      const vulnSupportedCiTypes = [
        getAssetTypeSystemName.server,
        getAssetTypeSystemName.desktops,
        getAssetTypeSystemName.laptops,
      ]
      d.isVulnSupportedCiType = systemNamePath.some(
        (name) => vulnSupportedCiTypes.indexOf(name) >= 0
      )
    }
    assetConfigInfo.value = d
    return d
  })
}

// Approvers may sit outside the asset's scope, so every fetch goes through the approval API.
const fetchRecord = () => {
  if (props.isApproval) {
    return getApprovalResourceDetailApi(
      props.moduleName === constants.CMDB ? props.approval.parentResource : props.moduleName,
      props.resourceId,
      isPortalLogin.value
    )
  }
  return getApi(props.moduleName, props.resourceId, { archived: true })
}

const getTicket = () => {
  loading.value = true
  asset.value = {}
  if (props.moduleName === constants.ASSET_SOFTWARE) {
    eoslInsightData.value = null
  }
  return fetchRecord()
    .then((assetData) => {
      loading.value = false
      asset.value = assetData
      emit('resource', assetData)
      applyFormRules()
      return assetData
    })
    .catch((e) => {
      console.error('Error loading asset detail:', e)
      error.value = e
      loading.value = false
      router.replace(
        props.moduleName === constants.CMDB
          ? getModuleRoute('asset', '', {
              params: { ciType: route.params.ciType },
            })
          : getModuleRoute('asset', '', {
              params: { assetType: route.params.assetType },
            })
      )
    })
}

const refreshPage = () => {
  activeTabKey.value = 'overview'
  refreshTicket().then(() => {
    nextTick(() => {
      setTabs(assetConfigInfo.value)
    })
  })
}

const refreshTicket = async (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  try {
    if (
      reRenderTabs &&
      reRenderTabs.indexOf(constants.EOSL_INSIGHT) >= 0 &&
      props.moduleName === constants.ASSET_SOFTWARE &&
      activeTabKey.value === constants.EOSL_INSIGHT
    ) {
      eoslLoading.value = true
      await nextTick()
    }
    const assetData = await fetchRecord()
    asset.value = assetData
    getRelationModuleCount()
    getPendingApprovalCount()
    if (
      reRenderTabs &&
      reRenderTabs.indexOf(activeTabKey.value) >= 0 &&
      activeTabKey.value !== constants.EOSL_INSIGHT
    ) {
      tabsRerenderCount.value = tabsRerenderCount.value + 1
    }
    if (
      reRenderTabs &&
      reRenderTabs.indexOf('approval') >= 0 &&
      allowedTabs.value.find((t) => t.id === 'approval') &&
      activeTabKey.value !== 'approval' &&
      assetData.approvalStatus !== 'pre_approved'
    ) {
      activeTabKey.value = 'approval'
      nextTick(() => {
        setTabs(assetConfigInfo.value)
      })
    }
    if (
      reRenderTabs &&
      reRenderTabs.indexOf('financial') >= 0 &&
      allowedTabs.value.find((t) => t.id === 'financial') &&
      activeTabKey.value === 'financial'
    ) {
      activeTabKey.value = 'financial'
      nextTick(() => {
        setTabs(assetConfigInfo.value)
      })
    }
    // Rebuild the tabs after a geolocation edit so the refreshed asset reaches
    // the Geolocation tab.
    if (reRenderTabs && reRenderTabs.indexOf('geolocation') >= 0) {
      nextTick(() => {
        setTabs(assetConfigInfo.value)
      })
    }
    if (props.moduleName === constants.ASSET_SOFTWARE) {
      const propertyGroups = await getPropertyGroupApi(props.moduleName, props.resourceId)
      eoslInsightData.value = extractEoslDataFromPropertyGroup(
        propertyGroups.assetPropertyGroupList || []
      )
      eoslLoading.value = false
    }
    if (props.moduleName !== constants.ASSET_SOFTWARE) {
      eoslInsightData.value = null
    }
    return assetData
  } finally {
    if (showLoader) loading.value = false
  }
}

const update = (change, forceUpdate = false, checkFormRules = true) => {
  if (Object.keys(change).length) {
    // Check on_field_change form rules before updating (matching ticket module pattern)
    if (
      checkFormRules &&
      formRulesContext.isFormRuleQualified({
        executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
        userTypes: 'all_users',
        eventType: eventTypeMap['change'],
        triggerFields: Object.keys(change),
      })
    ) {
      formRulesContext.applyFormRules(
        { ...asset.value, ...change },
        {},
        {
          executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
          userTypes: 'all_users',
          eventType: eventTypeMap['change'],
          triggerFields: Object.keys(change),
        }
      )
      return
    }
    // Use dynamic key access like Vue2: customRulesComputed[`${moduleName}AskForApproval`]
    const askForApproval = customRulesComputed[`${props.moduleName}AskForApproval`]?.value
    const message = askForApproval ? tc('your_request_is_submitted_for_approval') : undefined
    return updateApi(
      props.moduleName,
      {
        id: asset.value.id,
        type: asset.value.type,
        ...change,
      },
      props.moduleName === constants.CMDB ? constants.CI : undefined,
      undefined,
      message
    ).then((data) => {
      // Spread `change` last so explicitly-edited fields reflect instantly even
      // when the PATCH response serializer omits them (e.g. managedByGroupId /
      // managedById). Otherwise transformAssetForList sets the missing key to
      // undefined and clobbers the just-selected value until a full refresh.
      asset.value = { ...asset.value, ...data, ...change }
      if (props.onChange) {
        props.onChange(data)
      }
      if ('productId' in change || 'acquitionTime' in change) {
        refreshTicket(['financial'])
      }
      if ('assetTypeId' in change) {
        return props.moduleName === constants.ASSET_CONSUMABLE
          ? refreshTicket(['consumable_property'])
          : refreshTicket(['overview'])
      }
      if ('ciTypeId' in change) {
        refreshTicket(['overview'])
      }
      if ('assignedUserIds' in change) {
        getUsedByOrLocation()
      }
      // The Overview hosts the property groups; a serial change must reach them.
      if ('serialNumber' in change) {
        refreshTicket(['overview'])
      }
      if (isFormRulesAvailable.value) {
        refreshTicket()
      }
      if (
        askForApproval &&
        data.checkerApprovalStatus &&
        data.checkerApprovalStatus !== 'pre_approved'
      ) {
        return refreshTicket(['approval'])
      }
      // Force refresh for non-IT assets or when explicitly requested
      if (props.moduleName === constants.ASSET_NON_IT || forceUpdate === true) {
        return refreshTicket()
      }
      return data
    })
  }
  return props.moduleName === constants.ASSET_CONSUMABLE
    ? refreshTicket(['consumable_property'])
    : refreshTicket(['overview'])
}

const handleArchiveTicket = (archiveAgent) => {
  deleteAssetApi(props.moduleName, asset.value.id, {
    archiveAgent: archiveAgent,
  }).then(() => emit('delete'))
}

const handleVarianceDetection = () => {
  varianceDetectionManuallyApi(asset.value.id).then((data) => {
    return refreshTicket(['baseline'])
  })
}

const singleFieldRulesStateFn = (paramName) => {
  return (fieldRulesState.value || {})[paramName] || {}
}

const handleExpansionChange = (expanded) => {
  isAdditionalInfoExpanded.value = expanded
}

const getTabIcon = (tabId) => {
  return getIcon(tabId)
}

const handleShowEditFormModalTab = () => {
  formRulesContext.handleShowEditFormModal(asset.value)
}

const handleSubmitEditFormFn = (change) => {
  return update(change, false, false).then((data) => {
    formRulesContext.handleHideEditFormModal()
    formRulesContext.setInitState()
    applyFormRules()
    return data
  })
}
const handleCancel = () => {
  formRulesContext.handleHideEditFormModal()
  formRulesContext.setInitState()
  applyFormRules()
}
// Watchers
watch(
  () => props.resourceId,
  () => {
    getTicket()
  },
  { immediate: true }
)

watch(
  () => asset.value.assetTypeId,
  (newValue, preValue) => {
    if (newValue !== preValue && props.moduleName !== constants.CMDB) {
      getAssetTypeConfigInfo(constants.ASSET, 'assettype', newValue).then((info) => {
        setTabs(info)
      })
    }
  },
  { immediate: true }
)

watch(
  () => asset.value.ciTypeId,
  (newValue, preValue) => {
    if (newValue !== preValue && props.moduleName === constants.CMDB) {
      getAssetTypeConfigInfo(constants.CMDB, 'citype', newValue).then(() =>
        setTabs(assetConfigInfo.value)
      )
    }
  },
  { immediate: true }
)

watch(
  () => asset.value.swTypeId,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      setTabs(assetConfigInfo.value)
    }
  }
)

// Consumables open on Overview like every asset type. Only a tab consumables
// don't have is swapped out, never the user's choice.
watch([allowedTabs, activeTabKey], () => {
  if (
    props.moduleName !== constants.ASSET_CONSUMABLE ||
    !allowedTabs.value.length ||
    activeTabKey.value === 'linked_events'
  ) {
    return
  }
  const isOpenable = (id) => allowedTabs.value.some((t) => t.id === id && !t.disabled)
  if (!isOpenable(activeTabKey.value)) {
    activeTabKey.value = isOpenable('overview') ? 'overview' : 'consumable_property'
  }
})

// My Approvals replaces this tab strip with its own and mirrors these tabs read-only.
// The visible list, so sidebar-only surfaces (Notes) are not mirrored as tabs.
watch(visibleTabs, (tabs) => {
  if (props.isApproval) {
    emit('tabs-change', { tabs, singleFieldRulesStateFn })
  }
})

// Watch for tab changes to reset scroll position and fetch EOSL data
watch(activeTabKey, async (newTab, oldTab) => {
  // Reset scroll position
  nextTick(() => {
    if (detailViewRef.value && detailViewRef.value.resetScrollPosition) {
      detailViewRef.value.resetScrollPosition()
    }
  })

  // Fetch EOSL data when switching to EOSL tab
  if (newTab === constants.EOSL_INSIGHT && props.moduleName === constants.ASSET_SOFTWARE) {
    eoslLoading.value = true
    try {
      const propertyGroups = await getPropertyGroupApi(props.moduleName, props.resourceId)
      eoslInsightData.value = extractEoslDataFromPropertyGroup(
        propertyGroups.assetPropertyGroupList || []
      )
      setTabs(assetConfigInfo.value)
    } catch (error) {
      console.error('Failed to fetch EOSL data:', error)
    } finally {
      eoslLoading.value = false
    }
  }
})

watch([eoslInsightData, eoslLoading], () => {
  if (assetConfigInfo.value && Object.keys(assetConfigInfo.value).length) {
    setTabs(assetConfigInfo.value)
  }
})

// Watch for version changes and refresh EOSL data if on EOSL tab
watch(
  () => asset.value?.version,
  (newVersion, oldVersion) => {
    if (
      newVersion !== oldVersion &&
      oldVersion !== undefined &&
      activeTabKey.value === constants.EOSL_INSIGHT &&
      props.moduleName === constants.ASSET_SOFTWARE
    ) {
      refreshTicket([constants.EOSL_INSIGHT])
    }
  }
)

// AI page context for contextual AI assistance
const { setPageContext, clearPageContext } = usePageContext()

watch(
  () => asset.value,
  (newAsset) => {
    if (newAsset && newAsset.id) {
      const isCmdb = props.moduleName === constants.CMDB
      setPageContext({
        moduleName: isCmdb ? constants.CMDB : constants.ASSET,
        id: isCmdb ? newAsset.ciName : newAsset.name,
        ...(isCmdb
          ? { ciType: route.params.ciType, ciTypeId: newAsset.ciTypeId }
          : { assetType: props.moduleName, assetTypeId: newAsset.assetTypeId }),
      })
    }
  },
  { immediate: true, deep: true }
)

// The split view lifts ?activeTab (e.g. back from task create) off the URL into
// panel state; a KeepAlive'd panel never re-reads route.query, so claim it here.
const applyPendingPanelTab = () => {
  const requested = consumePendingPanelTab(Number(props.resourceId), props.moduleName)
  if (requested) activeTabKey.value = requested
}

onActivated(applyPendingPanelTab)

// Lifecycle
onMounted(() => {
  applyPendingPanelTab()
  getRelationModuleCount()
  getUsedByOrLocation()
  getPendingApprovalCount()
  // Portal approvers can't load the asset form (gated by My Assets / My CIs).
  if (!(props.isApproval && isPortalLogin.value)) {
    formMethods.fetchForm(constants.ASSET)
  }
})

onBeforeUnmount(() => {
  clearPageContext()
})
</script>
