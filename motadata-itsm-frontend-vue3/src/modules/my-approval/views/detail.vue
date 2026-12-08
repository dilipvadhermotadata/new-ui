<template>
  <!-- One skeleton for the whole screen: the embedded host skips its own in approval
       mode, so the approver fetch and the record fetch read as a single load. -->
  <div class="relative w-full flex-1 min-h-0 flex flex-col">
    <FlotoDetailV2Skeleton
      v-if="showSkeleton"
      description
      body="conversation"
      class="absolute inset-0 z-10 bg-[var(--page-background-color)]"
    />
    <FlotoFixedView v-if="approver && approver.id">
      <span v-if="!detailComponent"> {{ t(parentModuleName) }} details component missing !! </span>
      <FormRulesProvider :key="parentModuleName" :module-name="parentModuleName">
        <component
          :is="detailComponent"
          :back-link="backLink || modulesStore.getRoute()"
          :module-name="parentModuleName"
          :resource-id="approver.parentResourceId"
          :approval="approver"
          disabled
          :is-page="isPage"
          :approval-ask-on-status-id="approver.approvalAskOnStatusId"
          is-approval
          v-bind="sidebarAccess ? { sidebarAccess } : {}"
          :expanded="isAdditionalInfoExpanded"
          @update:expanded="handleExpansionChange"
          @expansion-change="handleExpansionChange"
          @resource="resource = $event"
          @tabs-change="assetTabState = $event"
          @hidden-tabs-change="ruleHiddenTabIds = $event"
        >
          <template #title-extra>
            <MTooltip v-if="recordDetailRoute">
              <template #trigger>
                <MButton
                  id="open-record-btn"
                  variant="neutral-lighter"
                  :shadow="false"
                  shape="circle"
                  class="!mx-1"
                  :aria-label="t('view_module', { module: tc(parentModuleName) })"
                  @click="openRecordInNewTab"
                >
                  <MIcon name="external-link" size="md" />
                </MButton>
              </template>
              {{ t('view_module', { module: tc(parentModuleName) }) }}
            </MTooltip>
          </template>
          <template v-slot:actions>
            <MRow>
              <MCol :size="12" class="!flex">
                <ApprovalDecisionActions
                  ref="listRef"
                  :status="approver.status"
                  :approval-settings="approvalSettings"
                  :approver="approver"
                  size="md"
                  @update="handleStatusChange"
                  @refresh="handleRefresh"
                >
                  <template v-slot:delegator-info>
                    <span
                      v-if="
                        user.delegatorApproval &&
                        user.delegatorApproval.indexOf(approver.userId) >= 0 &&
                        approver.status === 'pending'
                      "
                      class="self-end mt-1 flex items-center gap-1 whitespace-nowrap text-sm"
                    >
                      <span class="text-neutral-light">{{ t('on_behalf_of') }}</span>
                      <FlotoUserDrawer :user-id="approver.userId" />
                    </span>
                  </template>
                </ApprovalDecisionActions>
                <KnowledgeApprovalContainer
                  v-if="isKnowledgeDetail"
                  :resource-id="approver.parentResourceId"
                />
              </MCol>
            </MRow>
          </template>
          <template v-slot:comments>
            <MCol
              v-if="isKnowledgeDetail && resource.status !== 'expired'"
              v-bind="sidebarWidth"
              style="min-height: 120px"
            >
              <h6 class="text-primary font-normal">{{ t('comment', 2) }}</h6>
              <MDivider />
              <!-- Same compact single-type thread as the approval-stage drawer. -->
              <ConversationContainerV2
                :key="conversationRenderCount"
                compact
                :allowed-types="['comment_on_approval']"
                :module-name="constants.APPROVAL_STAGE"
                :resource-id="approver.stageId"
                :rich-box-rows="4"
                :empty-title="t('no_data')"
                empty-subtitle=""
                class="h-full"
              />
            </MCol>
          </template>
          <!-- V2 hosts pass their scroll column as the affix container and render these
               tabs in place of their own; the legacy knowledge host passes nothing. -->
          <template v-if="!isAdditionalInfoExpanded" #default="{ getAffixContainer }">
            <MDivider v-if="!getAffixContainer" />
            <div :class="{ 'detail-v2-tabs-wrap': getAffixContainer }">
              <MAffix
                :offset-top="getAffixContainer ? 0 : undefined"
                :get-affix-container="getAffixContainer"
              >
                <MTab
                  v-model:activeKey="activeTabKey"
                  size="small"
                  :class="
                    getAffixContainer
                      ? 'detail-v2-tab-bar detail-v2-tab-bar--sticky'
                      : 'affixed-tab'
                  "
                >
                  <MTabPane v-for="tab in detailTabs" :key="tab.id">
                    <template #tab>
                      <!-- V2 hosts match their own text-only tab bar; legacy hosts keep glyphs. -->
                      <div class="flex items-center">
                        <MIcon
                          v-if="!getAffixContainer"
                          :name="getIcon(tab.icon) || 'circle'"
                          size="lg"
                          class="mr-1"
                        />
                        <span>{{ tab.name }}</span>
                        <span v-if="tab.count" class="detail-v2-tab-count">{{ tab.count }}</span>
                      </div>
                    </template>
                  </MTabPane>
                </MTab>
              </MAffix>
            </div>
            <div
              :class="
                getAffixContainer
                  ? 'detail-v2-tab-content detail-v2-tab-content--in-scroll-col'
                  : 'flex flex-1 mb-4'
              "
            >
              <component
                :is="activeDetailTab.component"
                v-if="activeDetailTab"
                :key="activeDetailTab.renderKey || activeDetailTab.id"
                v-bind="activeDetailTab.props"
                v-on="activeDetailTab.listeners || {}"
              />
            </div>
          </template>
        </component>
      </FormRulesProvider>
    </FlotoFixedView>
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useInitMyApprovalModule } from '../composables/useInitMyApprovalModule'
import { useApprovalDetailTabs } from '../composables/useApprovalDetailTabs'
import { useAuthComputed } from '@state/auth/helpers'
import { useFormComputed, useFormMethods } from '@state/form/helpers'
import { useAssetTypeComputed } from '@state/asset-type/helpers'
import { useCiTypeComputed } from '@state/ci-type/helpers'
import { useModulesStore } from '@state/modulesStore'
import { useOpenPanels } from '@/composables/useOpenPanels'
import { provideApprovalDetailHost } from '@/composables/useApprovalDetailHost'
import Constants from '@constants'
import config from '../config'

// Components - Converted to Vue 3
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import ApprovalDecisionActions from '../components/approval-decision-action.vue'
import KnowledgeApprovalContainer from '../components/knowledge-approval-container.vue'
import NoteRules from '@components/note-rules/note-rules.vue'
import ConversationContainerV2 from '@components/conversation/v2/conversation-container-v2.vue'
import TicketDetailView from '@modules/ticket/components/detail.vue'
import Read from '@modules/knowledge/views/read.vue'
import AssetMovementDetail from '@/modules/asset-management/components/asset-movement-detail.vue'
import AssetDetailView from '@/modules/asset/components/detail.vue'
import PurchaseDetail from '@/modules/purchase/components/detail.vue'

// APIs
import { updateApproverApi } from '@components/approval/approval-api'
import { getApprovalSettingApi } from '@modules/approval/approval-api'
import { getApproverApi } from '../my-approval-api'
import { getRelationCountApi } from '@components/relation/relation-api'

// Utils
import { findValuePathWithItems } from '@data/recursive'
import { approvalStatusColor } from '@components/approval/approval-status-color'
import {
  customFieldsForAllAssetType,
  customFieldAttributesTypePrefix,
  customFieldAttributesModuleName,
} from '@modules/asset/helpers/asset-custom-fields'
import { getIcon } from '@/utils/get-icon'
import { TAB_GROUP, getApprovalTabGroup, buildOwnTabs } from '../helpers/approval-detail-tabs'

defineOptions({ name: 'DetailView' })

// Props
const props = defineProps({
  backLink: { type: Object, default: undefined },
  // Approver id. Passed by the split panel (DetailPane); the full-page route reads it from the URL.
  resourceId: { type: [String, Number], default: undefined },
  // false inside the split panel, where closing the tab replaces the back button.
  isPage: { type: Boolean, default: true },
  sidebarWidth: { type: Object, default: () => ({ size: 12 }) },
})

// Composables
const { t, tc } = useI18n()
const route = useRoute()
const router = useRouter()

// Store computed helpers
const authComputed = useAuthComputed()
const formComputed = useFormComputed()
const { fetchForm } = useFormMethods()
const assetTypeComputed = useAssetTypeComputed()
const ciTypeComputed = useCiTypeComputed()
const modulesStore = useModulesStore()
const initMyApprovalModule = useInitMyApprovalModule()
const { setPanelName } = useOpenPanels()
provideApprovalDetailHost()

// Constants
const constants = Constants

// Template refs
const listRef = ref(null)
const noteDrawer = ref(null)

// Reactive data
const loading = ref(true)
const approver = ref({})
const approvalSettings = ref({})
const pendingChanges = ref(null)
const conversationRenderCount = ref(1)
const activeTabKey = ref('work')
const isAdditionalInfoExpanded = ref(false)
const changeStage = ref(undefined)
const relationCount = ref(0)
const resource = ref({})
const approvalContainerKey = ref(0)
let resolveNote
let rejectNote

// Computed properties from store helpers
const { isPortalLogin, user } = authComputed

const parentModuleName = computed(() => {
  if (
    [constants.CI_FIELD_TRANSITION_HISTORY, constants.CMDB].indexOf(
      approver.value.parentResource
    ) >= 0
  ) {
    return constants.CMDB
  }
  return approver.value.parentResource
})

const approvalTabGroup = computed(() => getApprovalTabGroup(parentModuleName.value))
const isTicket = computed(() => approvalTabGroup.value === TAB_GROUP.TICKET)
const isAsset = computed(() => approvalTabGroup.value === TAB_GROUP.ASSET)

const isAssetMovement = computed(() => approvalTabGroup.value === TAB_GROUP.ASSET_MOVEMENT)

// Knowledge and asset movement hosts never emit their record, so they only wait on the approver.
const hostEmitsResource = computed(
  () => isTicket.value || isAsset.value || approvalTabGroup.value === TAB_GROUP.PURCHASE
)
const showSkeleton = computed(
  () => loading.value || (hostEmitsResource.value && !resource.value.id)
)

const detailComponent = computed(() => {
  if (isTicket.value) {
    return TicketDetailView
  }
  if (isAsset.value) {
    return AssetDetailView
  }
  if (isAssetMovement.value) {
    return AssetMovementDetail
  }
  if (isKnowledgeDetail.value) {
    return Read
  }
  if (approvalTabGroup.value === TAB_GROUP.PURCHASE) {
    return PurchaseDetail
  }
  return undefined
})

// Form and type store computed properties
const { assetForm } = formComputed
const { assetTypes } = assetTypeComputed
const { ciTypes } = ciTypeComputed

// Custom fields computed properties
const customFields = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(parentModuleName.value)
  return (
    ((assetForm.value || {}).fields || []).filter(
      (f) =>
        f.attributes.model === customFieldAttributesModuleName(parentModuleName.value) &&
        !f.attributes[`${typePrefix}PropertyType`] &&
        !f.attributes[`${typePrefix}ComponentType`]
    ) || []
  )
})

const customFieldsForAll = computed(() => {
  return customFieldsForAllAssetType(customFields.value, parentModuleName.value)
})

const purchaseCustomFormFields = computed(() => {
  if ([constants.PURCHASE].indexOf(parentModuleName.value) >= 0) {
    // TODO: Implement purchase fields logic when form store is ready
    return []
  }
  return []
})

const priceCustomFields = computed(() => {
  if ([constants.PURCHASE].indexOf(parentModuleName.value) >= 0) {
    return purchaseCustomFormFields.value.filter((f) => f.attributes.costField === 'true')
  }
  return []
})

const isKnowledgeDetail = computed(() => {
  return [constants.KNOWLEDGE].indexOf(parentModuleName.value) >= 0
})

// FlotoLink's as-button mode ignores target and navigates in place, so open the tab here.
const openRecordInNewTab = () => {
  window.open(router.resolve(recordDetailRoute.value).href, '_blank', 'noopener,noreferrer')
}

// Uses the loaded record's id: for field-transition approvals parentResourceId is not the record.
// Portal users have no access to these technician routes, so they get no link.
const recordDetailRoute = computed(() => {
  const id = resource.value.id
  const moduleName = parentModuleName.value
  if (isPortalLogin.value || !id) {
    return undefined
  }
  const { getModuleRoute } = modulesStore
  if (isTicket.value) {
    return getModuleRoute('ticket', 'view', { params: { id, ticketType: moduleName } })
  }
  if (
    [constants.ASSET_HARDWARE, constants.ASSET_NON_IT, constants.ASSET_CONSUMABLE].includes(
      moduleName
    )
  ) {
    return getModuleRoute('asset', 'view', { params: { id, assetType: moduleName } })
  }
  if (moduleName === constants.CMDB) {
    return getModuleRoute('cmdb', 'view', { params: { id, ciType: constants.CMDB } })
  }
  if (moduleName === constants.PURCHASE) {
    return getModuleRoute('purchase', 'view', { params: { id } })
  }
  if (moduleName === constants.ASSET_MOVEMENT) {
    return getModuleRoute('asset-management', 'movement-view', { params: { id } })
  }
  if (moduleName === constants.KNOWLEDGE) {
    return getModuleRoute('knowledge', 'read', { params: { id } })
  }
  return undefined
})

// Values this screen contributes to its own tabs; buildOwnTabs shapes them, so every
// tab descriptor on this screen lives in approval-detail-tabs.js.
const ownTabs = computed(() =>
  buildOwnTabs({
    t,
    tc,
    record: resource.value,
    moduleName: parentModuleName.value,
    approver: approver.value,
    changeStage: changeStage.value,
    isTicket: isTicket.value,
    isAsset: isAsset.value,
    priceCustomFields: priceCustomFields.value,
    relationCount: relationCount.value,
    conversationRenderCount: conversationRenderCount.value,
    approvalContainerKey: approvalContainerKey.value,
    relationListeners: {
      'relation-added': handleRelationCount,
      'relation-removed': handleRelationRemoved,
      refresh: handleRefresh,
    },
  })
)

// Tab list the asset details screen built for this asset (emitted via tabs-change).
const assetTabState = ref({ tabs: [] })

// Tabs the record's form rules hide on its details screen (emitted via hidden-tabs-change).
const ruleHiddenTabIds = ref([])

const {
  tabs: detailTabs,
  activeTab: activeDetailTab,
  sidebarAccess,
} = useApprovalDetailTabs({
  resource,
  parentModuleName,
  activeTabKey,
  ownTabs,
  assetTabState,
  ruleHiddenTabIds,
})

// Methods
const handleExpansionChange = (expanded) => {
  isAdditionalInfoExpanded.value = expanded
}

const getRelationModuleCount = () => {
  if (isTicket.value || isAsset.value || parentModuleName.value === constants.PURCHASE) {
    return getRelationCountApi(parentModuleName.value, resource.value.id).then((data) => {
      relationCount.value = Object.values(data || {}).reduce((sum, value) => sum + value, 0)
    })
  }
}

const handleRelationCount = () => {
  relationCount.value = 0
  getRelationModuleCount()
}

const handleRelationRemoved = () => {
  relationCount.value = 0
  getRelationModuleCount()
}

const handleRefresh = () => {
  getApproverData()
  approvalContainerKey.value += 1
}

const getApproverData = async () => {
  try {
    const data = await getApproverApi(props.resourceId ?? route.params.id, isPortalLogin.value, {
      archived: true,
    })
    approver.value = data
    // The portal change form is gated by My Changes; cache it as this record's approver so the
    // module init reuses it. Asset/CI approvals skip the form entirely (useInitMyApprovalModule).
    if (isPortalLogin.value && parentModuleName.value === constants.CHANGE) {
      await fetchForm(constants.CHANGE, {
        approvalRef: { model: data.parentResource, id: data.parentResourceId },
      })
    }
    // Initialize module-wise API calls based on parent resource
    if ((approver.value || {}).parentResource) {
      await initMyApprovalModule(approver.value.parentResource)
    }
    loading.value = false
  } catch (error) {
    // A panel sits over the list, so leave the user there instead of replacing the route.
    if (props.isPage) {
      router.replace({ name: '404' })
    } else {
      loading.value = false
    }
  }
}

const handleNoteAdded = (data) => {
  return handleStatusChange({ ...data, ...pendingChanges.value }, true)
    .then((data) => {
      noteDrawer.value.closeForm()
      pendingChanges.value = null
      if (typeof resolveNote === 'function') {
        resolveNote(data)
      }
      conversationRenderCount.value += 1
    })
    .catch(() => {
      if (typeof rejectNote === 'function') {
        rejectNote()
      }
    })
}

const handleStatusChange = (status, forceUpdate = false) => {
  if (
    status.status === 'rejected' &&
    approvalSettings.value.noteRequiredToReject &&
    forceUpdate === false
  ) {
    return new Promise((resolve, reject) => {
      pendingChanges.value = status
      noteDrawer.value.openForm()
      resolveNote = resolve
      rejectNote = reject
    })
  }
  return updateApproverApi({ id: approver.value.id, ...status }, isPortalLogin.value).then(
    (data) => {
      approver.value = {
        ...approver.value,
        ...status,
      }
    }
  )
}

const selectedAssetTypes = (resource) => {
  const typePrefix = customFieldAttributesTypePrefix(parentModuleName.value)
  if (resource[`${typePrefix}TypeId`]) {
    const collection = assetTypes.value
    const assetTypeId = resource[`${typePrefix}TypeId`]
    const path = findValuePathWithItems(collection, assetTypeId)
    const rootItem = path[0]
    return {
      list: path,
      ...rootItem,
    }
  }
  return {}
}

const customFieldForAssetType = (resource) => {
  const typePrefix = customFieldAttributesTypePrefix(parentModuleName.value)
  if (!resource[`${typePrefix}TypeId`]) {
    return {}
  }
  const fullPath = selectedAssetTypes(resource).list
  const assetTypeFields = {}
  fullPath.forEach((p) => {
    const c = customFields.value.filter((f) => f.attributes[`${typePrefix}TypeId`] === String(p.id))
    assetTypeFields[p.id] = c
  })
  return assetTypeFields
}

const totalCustomFields = (resource) => {
  const assetTypeFields = customFieldForAssetType(resource)
  let f = []
  Object.keys(assetTypeFields).map((i) => {
    f = f.concat(assetTypeFields[i])
  })
  return [...f, ...customFieldsForAll.value]
}

const isConstomFieldAvailable = (resource) => {
  if ((totalCustomFields(resource) || []).length > 0) {
    return true
  }
  return false
}

// Watchers
watch(
  resource,
  () => {
    getRelationModuleCount()
  },
  { immediate: true }
)

// The panel tab is keyed by the approver, but labelled with the record under approval.
// Asset movement never emits its record, so the tab keeps the generic label.
// Status is a source too: a decision made here must reach the tab's hover card.
watch([() => approver.value.id, () => approver.value.status, resource], () => {
  if (props.isPage || !approver.value.id) {
    return
  }
  const entries = [
    {
      key: 'approval',
      prefix: tc('approval'),
      label: t(approver.value.status),
      color: approvalStatusColor(approver.value.status),
    },
    { key: 'type', prefix: t('type'), label: tc(parentModuleName.value) },
  ]
  if (approver.value.approvalRequesterName) {
    entries.push({ key: 'requested_by', label: approver.value.approvalRequesterName, user: true })
  }
  const meta = { entries }
  const record = resource.value
  const name = record.name || record.ciName
  if (name) {
    setPanelName(
      Number(props.resourceId),
      config.name,
      name,
      record.subject || record.displayName || record.ciDisplayName || null,
      meta
    )
  } else {
    setPanelName(Number(props.resourceId), config.name, t('approval'), null, meta)
  }
})

// Lifecycle
onMounted(async () => {
  try {
    const data = await getApprovalSettingApi()
    approvalSettings.value = data
  } catch (error) {}
  getApproverData()
})
</script>
