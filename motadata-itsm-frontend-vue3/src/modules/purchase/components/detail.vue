<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading && !isApproval"
    skeleton="detail-v2"
  >
    <PurchaseDetailV2
      v-if="purchase.id"
      :resource="purchase"
      :module-name="moduleName"
      :disabled="isPurchaseDisabled"
      :update-api="update"
      :allowed-tabs="enabledTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      :purchase-status="purchaseStatus"
      :pending-approval-count="pendingApprovalCount"
      :cost-center-name="costCenterName"
      :vendor-name="vendorName"
      :relation-disabled="isRelationDisabled"
      :is-approval="isApproval"
      :approval="approval"
      v-bind="{ ...$attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @relation-added="handleRelationCount"
      @relation-removed="handleRelationRemoved"
      @refresh-page="refreshPage"
      @refresh="refreshPurchase"
      @inner-tab-change="settlementsInnerTab = $event"
    >
      <template v-slot:before-title>
        <FlotoBackButton
          v-if="isPage"
          :to="backLink || modulesStore.getModuleRoute('purchase', '')"
          class="text-neutral-light mr-2 mt-1"
        />
        <span v-else-if="!isApproval"><slot /></span>
      </template>
      <template #title-extra>
        <slot name="title-extra" />
      </template>
      <template v-slot:actions>
        <slot name="actions">
          <slot name="action-before" />
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('refresh')"
                @click="refreshPurchase([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <CancelPurchaseBtn
            v-if="
              purchaseStatus === statusName['ordered'] || purchaseStatus === statusName['rejected']
            "
            :update-api="handleCancelPurchase"
            :module-name="moduleName"
            :purchase="purchase"
          />
          <ClosePurchaseBtn
            v-if="purchaseStatus === statusName['received']"
            :update-api="handleClosePurchase"
            :module-name="moduleName"
            :purchase="purchase"
          />
          <ActionMenu
            :purchase="purchase"
            :module-name="moduleName"
            :disabled="isPurchaseDisabled"
            :update-api="update"
            :price-custom-fields="priceCustomFields"
            :purchase-status="purchaseStatus"
            @archive="handleArchivePurchase"
            @update="update"
            @refresh="refreshPurchase"
            @signature-sent="() => refreshPurchase(['signature'])"
            @received-item-changed="refreshPurchase(['purchase_detail'])"
            @approval-changed="refreshPurchase(['approval'])"
          />
          <slot name="action-after" />
        </slot>
      </template>
      <!-- my-approval renders its own approval-scoped tab strip through the
           default slot; without one, the shell keeps its built-in tabs. -->
      <template v-if="isApproval && $slots.default" #tabs="tabsSlot">
        <slot :ticket="purchase" v-bind="tabsSlot" />
      </template>
    </PurchaseDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
    <DialogRulesConfirmModal
      ref="dialogRulesConfirmModalRef"
      :module-name="moduleName"
      @confirm="handleConfirmDialogRule"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { defineAsyncComponent, ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Bus from '@utils/emitter'
import CloneDeep from 'lodash/cloneDeep'
import Intersection from 'lodash/intersection'
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
const RelationContainer = defineAsyncComponent(
  () => import('@/components/relation/relation-container.vue')
)
import ConversationContainerV2 from '@/components/conversation/v2/conversation-container-v2.vue'
import { getApprovalResourceDetailApi } from '@/modules/my-approval/my-approval-api'
import { getRelationCountApi } from '@/components/relation/relation-api'
import { getResourceApprovalsApi } from '@components/approval/approval-api'
import { getCostCentersApi } from '@/modules/purchase-management/api/cost-center-api'
import { getApi, updateApi, deleteApi } from '../purchase-api'
const ApprovalContainer = defineAsyncComponent(
  () => import('@/components/approval/approval-container.vue')
)
import NoteRules from '@/components/note-rules/note-rules.vue'
import DialogRulesConfirmModal from '@/components/dialog-rules/dialog-rules.vue'
const SettlementsTab = defineAsyncComponent(() => import('./settlement-tab/settlements-tab.vue'))
import ActionMenu from './action-menu.vue'
import PurchaseDetailV2 from './detail/detail-v2.vue'
const PurchaseDetailTab = defineAsyncComponent(() => import('./purchase-detail-tab.vue'))
import PurchaseOverview from './overview/purchase-overview.vue'
import ClosePurchaseBtn from './close-purchase-btn.vue'
import CancelPurchaseBtn from './cancel-purchase-btn.vue'
const SignatureContainer = defineAsyncComponent(
  () => import('@/components/signature/signature-container.vue')
)
import { searchResourceDigitalSignaturesApi } from '@/modules/digital-signature/digital-signature-api'
import { getPurchaseStatusSystemName } from '../helpers/status'
import Constants from '@constants'
import { useFormStore } from '@/state/form/formStore'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useStatusMethods } from '@/state/status/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useFormMethods } from '@/state/form/helpers'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { usePreferenceComputed } from '@/state/preference'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import datetime from '@/filters/datetime'

defineOptions({ name: 'PurchaseDetail', inheritAttrs: false })

const emit = defineEmits(['resource', 'delete'])
const props = defineProps({
  moduleName: { type: String, required: true },
  useTransition: { type: Boolean, default: false },
  useTemplate: { type: Boolean, default: false },
  resourceId: { type: [String, Number], required: true },
  onChange: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  // false inside the shared list+detail split panel, whose own tab strip already
  // carries a close action — a page-level back button would conflict with it.
  isPage: { type: Boolean, default: true },
})

const router = useRouter()
const route = useRoute()
const modulesStore = useModulesStore()
const { t, tc, __t, __tc } = useI18n()

// Stores/composables
const formStore = useFormStore()
const { isPortalLogin } = useAuthComputed()
const { technicianOptions } = useTechnicianComputed()
const { findStatusFromId } = useStatusMethods()
const { fetchForm } = useFormMethods()
const customRulesComputed = useCustomRulesComputed()
const { myAllowedModules } = usePreferenceComputed()

// Local state
const statusName = getPurchaseStatusSystemName
const pendingChanges = ref(null)
const purchase = ref({})

const activeTabKey = ref(route.query.activeTab || 'overview')
const tabsRerenderCount = ref(1)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
const settlementsInnerTab = ref(null)
// Per-module counts feed the Overview's related-record chips; the sum is the
// Relations tab badge.
const relationCountByModule = ref({})
const relationCount = computed(() =>
  Object.values(relationCountByModule.value).reduce((sum, count) => sum + Number(count), 0)
)
const pendingApprovalCount = ref(0)
// The record carries only the cost center id; both the meta bar and the Overview
// want the name, so it resolves once here instead of twice in the children.
const costCenterName = ref('')
// displayName is pending on the backend; until then only the code shows.
const vendorName = computed(() => {
  const { name, displayName } = purchase.value.vendorInfo || {}
  return [name, displayName].filter(Boolean).join(': ')
})

// Labels the split-view tab and fills its hover card. A purchase order leaves
// `name` empty and carries PO-… on displayName; the composable probes both.
function mapPanelTabInfo(r) {
  const status = findStatusFromId(props.moduleName, r.statusId) || {}
  return {
    meta: {
      entries: [
        status.text && { key: 'status', label: status.text, color: status.color },
        vendorName.value && { key: 'vendor', prefix: tc('vendor'), label: vendorName.value },
        r.requiredByTime && {
          key: 'required_by',
          prefix: t('required_by'),
          label: datetime(r.requiredByTime, undefined, false),
        },
      ].filter(Boolean),
    },
  }
}

usePanelTabInfo(() => props.moduleName, purchase, mapPanelTabInfo)
const hasSignatureData = ref(false)

// Template refs
const noteDrawer = ref(null)
const dialogRulesConfirmModalRef = ref(null)

// Computed
const purchaseStatus = computed(() => {
  const status = findStatusFromId(props.moduleName, purchase.value.statusId) || {}
  return status.systemName
})

const customFormFields = computed(() => {
  return formStore.getFields(props.moduleName, {
    exclude: [...(props.useTemplate ? [] : ['template'])],
  })
})

const priceCustomFields = computed(() => {
  return (customFormFields.value || []).filter((f) => f.attributes.costField === 'true')
})

const isPurchaseCancelled = computed(() => purchaseStatus.value === statusName['cancelled'])
const isPurchaseClosed = computed(() => purchaseStatus.value === statusName['closed'])
const isPurchaseDisabled = computed(
  () => props.disabled || isPurchaseCancelled.value || isPurchaseClosed.value
)
// Linking is closed while an order awaits approval or has been turned down.
const isRelationDisabled = computed(() =>
  [statusName['sent_for_approval'], statusName['rejected'], statusName['cancelled']].includes(
    purchaseStatus.value
  )
)

const enabledTabs = computed(() => allowedTabs.value.filter((tab) => !tab?.disabled))
const tabComponent = computed(
  () => (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
)
const tabComponentProps = computed(
  () => (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
)

const assigneeEmail = computed(() => {
  if (purchase.value.technicianId) {
    return (technicianOptions.value.find((t) => t.id === purchase.value.technicianId) || {}).email
  }
  return undefined
})

// Watchers
watch(
  () => props.resourceId,
  () => {
    getPurchase()
  },
  { immediate: true }
)
watch(activeTabKey, (newValue, preValue) => {
  if (preValue === 'settlements') {
    settlementsInnerTab.value = null
    setTabs()
  }
})

// Event bus
function conversationHandler(e, k, command, nextCommand) {
  let availableCommands = []
  if (route.params.ticketType === Constants.PURCHASE) {
    availableCommands = ['collaborate', 'note']
  }
  if (availableCommands.indexOf(nextCommand) >= 0 && activeTabKey.value !== 'work') {
    activeTabKey.value = 'work'
  }
}

onMounted(() => {
  setTabs()
  Bus.on('conversation', conversationHandler)
  getRelationModuleCount()
  fetchForm(props.moduleName)
})

onBeforeUnmount(() => {
  Bus.off('conversation', conversationHandler)
})

// Methods
function getRelationModuleCount() {
  return getRelationCountApi(props.moduleName, props.resourceId).then((data) => {
    relationCountByModule.value = data || {}
    setTabs()
    // Removing the last relation drops the tab from under the user.
    ensureActiveTabExists()
  })
}

// Counted from the same endpoint the Approvals tab reads, so the badge and the
// Overview counter cannot disagree with the list.
function getPendingApprovalCount() {
  if (!purchase.value.approvalStatus || purchase.value.approvalStatus === 'pre_approved') {
    pendingApprovalCount.value = 0
    return Promise.resolve()
  }
  return getResourceApprovalsApi(props.moduleName, props.resourceId)
    .then((data) => {
      pendingApprovalCount.value = (data.items || []).filter((a) => a.status === 'pending').length
    })
    .catch(() => {
      pendingApprovalCount.value = 0
    })
    .finally(setTabs)
}

// Cost center has no id filter server-side (see cost-center-api.js), so this is a
// list scan — one per record load, not one per consumer.
function resolveCostCenterName() {
  const id = purchase.value.costCenter
  if (!id) {
    costCenterName.value = ''
    return Promise.resolve()
  }
  return getCostCentersApi()
    .then(({ items }) => {
      costCenterName.value = (items.find((c) => c.id === id) || {}).name || ''
    })
    .catch(() => {
      costCenterName.value = ''
    })
}

// Adding from the header: land the user on the result. The tab is hidden while
// the count is zero, so this waits for the refetch that rebuilds the tab list.
function handleRelationCount() {
  return getRelationModuleCount().then(() => {
    if (!enabledTabs.value.some((t) => t.id === 'relation')) return
    activeTabKey.value = 'relation'
    // Remounts the tab body too, in case the user was already on Relations.
    tabsRerenderCount.value = tabsRerenderCount.value + 1
  })
}

function handleRelationRemoved() {
  getRelationModuleCount()
}

const canViewSignatures = computed(
  () =>
    myAllowedModules.value.includes(`${props.moduleName}.digital_signature.view`) ||
    myAllowedModules.value.includes(`${props.moduleName}.digital_signature.manage`)
)

function fetchSignatureAndSetTabs() {
  if (!purchase.value?.id || !canViewSignatures.value) {
    setTabs()
    return Promise.resolve()
  }
  hasSignatureData.value = false
  return searchResourceDigitalSignaturesApi(props.moduleName, purchase.value.id, undefined, 1, 0)
    .then(({ items }) => {
      hasSignatureData.value = Array.isArray(items) && items.length > 0
      setTabs()
      ensureActiveTabExists()
    })
    .catch(() => {
      hasSignatureData.value = false
      setTabs()
      ensureActiveTabExists()
    })
}

function setTabs() {
  let tabs = [
    {
      id: 'overview',
      name: tc('overview'),
      component: PurchaseOverview,
      componentProps: {
        relationCountByModule: relationCountByModule.value,
        vendorName: vendorName.value,
      },
    },
    {
      id: 'purchase_detail',
      name: `${t('purchase_details')}`,
      component: PurchaseDetailTab,
      componentProps: {
        priceCustomFields: priceCustomFields.value,
      },
    },
    {
      id: 'work',
      name: tc('conversation'),
      component: ConversationContainerV2,
      componentProps: {
        allowKnowledges: true,
        usePrivateIndicator: false,
        richBoxRows: 8,
        alwaysEditable: true,
        stickySearch: true,
        offsetTop: 38,
        isDeletable: !isPurchaseDisabled.value,
        // A purchase order has no requester to split the thread by.
        audienceFilter: false,
        // The container's defaults talk about "this ticket".
        emptyTitle: t('no_conversations_yet'),
        emptySubtitle: t('no_conversations_yet_subtitle'),
      },
    },
    {
      id: 'relation',
      name: tc('relation', 2),
      // The V2 container hides empty module chips, so at zero this would render a
      // blank panel; adding is driven from the header's Add Relation control.
      disabled: relationCount.value === 0,
      component: RelationContainer,
      componentProps: {
        disabled: isRelationDisabled.value,
        stickySearch: true,
        offsetTop: 38,
        relationCountByModule: relationCountByModule.value,
      },
    },
    {
      id: 'approval',
      name: tc('approval', 2),
      component: ApprovalContainer,
    },
    {
      id: 'settlements',
      name: __tc('settlements'),
      component: SettlementsTab,
      componentProps: {
        defaultActive: settlementsInnerTab.value,
      },
    },
    ...(hasSignatureData.value && canViewSignatures.value
      ? [
          {
            id: 'signature',
            name: tc('signature', 2),
            component: SignatureContainer,
          },
        ]
      : []),
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
    },
  ]
  if (!purchase.value.approvalStatus || purchase.value.approvalStatus === 'pre_approved') {
    tabs = tabs.filter((t) => t.id !== 'approval')
  }
  if (
    [
      statusName['ordered'],
      statusName['partially_received'],
      statusName['received'],
      statusName['closed'],
    ].indexOf(purchaseStatus.value) === -1
  ) {
    tabs = tabs.filter((t) => t.id !== 'settlements')
  }
  // The Overview's chips only link to tabs that exist for this order.
  tabs[0].componentProps.visibleTabIds = tabs.filter((t) => !t.disabled).map((t) => t.id)
  allowedTabs.value = Object.freeze(tabs)
}

// A tab can disappear from the rebuilt set (signature tab after its last signer is
// deleted), which would strand the user on an empty tab.
function ensureActiveTabExists() {
  const tabs = enabledTabs.value
  if (tabs.length && !tabs.some((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = tabs[0].id
  }
}

// Approvers may sit outside the record's scope, so every fetch goes through the approval API.
function fetchRecord() {
  const api = props.isApproval ? getApprovalResourceDetailApi : getApi
  return api(props.moduleName, props.resourceId, isPortalLogin.value)
}

function getPurchase() {
  loading.value = true
  purchase.value = {}
  return fetchRecord()
    .then((data) => {
      loading.value = false
      purchase.value = data
      emit('resource', data)
      getPendingApprovalCount()
      resolveCostCenterName()
      return fetchSignatureAndSetTabs().then(() => data)
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace(
        modulesStore.getModuleRoute('purchase', '', {
          params: { purchaseType: route.params.purchaseType },
        })
      )
    })
}

function refreshPage() {
  activeTabKey.value = 'purchase_detail'
  refreshPurchase()
}

function refreshPurchase(reRenderTabs = undefined, showLoader = false) {
  if (showLoader) loading.value = true
  return fetchRecord()
    .then((data) => {
      purchase.value = data
      getRelationModuleCount()
      getPendingApprovalCount()
      resolveCostCenterName()
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        // Rebuild first: the key bump remounts the tab component, and a remounted
        // SettlementsTab reads defaultActive only on mount.
        setTabs()
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      return fetchSignatureAndSetTabs().then(() => {
        if (
          reRenderTabs &&
          reRenderTabs.indexOf('approval') >= 0 &&
          allowedTabs.value.find((t) => t.id === 'approval') &&
          activeTabKey.value !== 'approval'
        ) {
          activeTabKey.value = 'approval'
        }
        if (
          reRenderTabs &&
          reRenderTabs.indexOf('purchase_detail') >= 0 &&
          allowedTabs.value.find((t) => t.id === 'purchase_detail') &&
          activeTabKey.value !== 'purchase_detail'
        ) {
          activeTabKey.value = 'purchase_detail'
        }
        if (
          reRenderTabs &&
          reRenderTabs.indexOf('signature') >= 0 &&
          allowedTabs.value.find((t) => t.id === 'signature') &&
          activeTabKey.value !== 'signature'
        ) {
          activeTabKey.value = 'signature'
        }
        return data
      })
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

function handleClosePurchase(change) {
  const noteRequiredFields = customRulesComputed.getFields(props.moduleName) || []
  if (noteRequiredFields.indexOf('po_closer') >= 0) {
    pendingChanges.value = change
    noteDrawer.value.openForm()
    return Promise.resolve({})
  } else {
    return update(change)
  }
}

function handleCancelPurchase(change) {
  const noteRequiredFields = customRulesComputed.getFields(props.moduleName) || []
  if (noteRequiredFields.indexOf('po_cancellation') >= 0) {
    pendingChanges.value = change
    noteDrawer.value.openForm()
    return Promise.resolve({})
  } else {
    return update(change)
  }
}

function update(change, forceUpdate = false) {
  if (Object.keys(change).length) {
    const noteRequiredFields = CloneDeep(
      (customRulesComputed.getFields(props.moduleName) || []).map((i) => `${i}`)
    )
    if (Intersection(noteRequiredFields, Object.keys(change)).length && forceUpdate === false) {
      pendingChanges.value = change
      noteDrawer.value.openForm()
      return Promise.resolve()
    } else if (
      !forceUpdate &&
      dialogRulesConfirmModalRef.value?.showIfQualified(
        change,
        undefined,
        undefined,
        purchase.value
      )
    ) {
      pendingChanges.value = change
      return Promise.resolve()
    }
    return updateApi({
      id: purchase.value.id,
      ...change,
    }).then((data) => {
      pendingChanges.value = null
      purchase.value = { ...purchase.value, ...data }
      if (props.onChange) {
        props.onChange(data)
      }
      // The Overview reads the vendor through setTabs' snapshot, so a sidebar
      // or edit-drawer save must rebuild it or the Vendor card goes stale.
      setTabs()
      return data
    })
  }
  return refreshPurchase(['approval'])
}

function handleNoteAdded(data) {
  const changes = { ...data, ...pendingChanges.value }
  if (
    dialogRulesConfirmModalRef.value?.showIfQualified(changes, undefined, undefined, purchase.value)
  ) {
    noteDrawer.value.closeForm()
    pendingChanges.value = changes
    return Promise.resolve()
  }
  return update(changes, true).then(() => {
    noteDrawer.value.closeForm()
    refreshPurchase(['work'])
  })
}

function handleConfirmDialogRule() {
  const changes = { ...pendingChanges.value }
  return update(changes, true).then(() => {
    dialogRulesConfirmModalRef.value.handleHide()
    if ('notes' in changes) refreshPurchase(['work'])
  })
}

function handleArchivePurchase() {
  deleteApi(purchase.value.id).then(() => emit('delete'))
}
</script>
