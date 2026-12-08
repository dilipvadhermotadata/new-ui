<template>
  <FlotoContentLoader
    :loading="loading"
    skeleton="detail-v2"
    :skeleton-props="{ description: true, body: 'conversation', navigation: false }"
    class="!h-100"
  >
    <SuggestedFieldValuesProvider :resource-list="[resource]" :module-name="constants.REQUEST">
      <DetailV2
        v-if="resource.id"
        is-portal
        :resource="resource"
        :module-name="constants.REQUEST"
        :update-api="handleUpdate"
        :disabled="disabled"
        :is-ticket-closed="isTicketClosed"
        :allowed-fields="allowedSidebarFields"
        :hidden-fields="hiddenFields"
        :is-required-fn="isRequiredFn"
        :is-allowed-to-edit-due-by="false"
        :single-field-rules-state-fn="singleFieldRulesStateFn"
        :is-form-rules-available="isFormRulesAvailable"
        :allowed-tabs="visibleTabs"
        :active-tab-key="activeTabKey"
        @update:active-tab-key="activeTabKey = $event"
        @edit-request-info-tab="handleEditSubject"
      >
        <template #before-title>
          <FlotoBackButton
            v-if="isPage"
            :to="modulesStore.getModuleRoute('support-portal', 'my-requests')"
            class="text-neutral-light mx-2 mt-1"
          />
        </template>

        <template #title-append>
          <MTooltip v-if="!isTicketClosed && !isParentRequest">
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                :aria-label="t('edit')"
                @click="handleEditSubject"
              >
                <MIcon name="lucide-square-pen" size="md" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <InsertKnowledge
            v-if="
              supportPortalConfigComputed.allowRequesterToAccessKB.value &&
              supportPortalConfigComputed.showRelatedKnowledge.value
            "
            :resource="resource"
            disabled
            :title="t('view_knowledge')"
          >
            <template #trigger="{ open }">
              <MTooltip>
                <template #trigger>
                  <MButton shape="circle" variant="neutral-lighter" :shadow="false" @click="open">
                    <MIcon name="lucide-lightbulb" size="md" />
                  </MButton>
                </template>
                {{ t('view_knowledge') }}
              </MTooltip>
            </template>
          </InsertKnowledge>
        </template>

        <template #actions>
          <div class="flex flex-col items-end">
            <div class="flex items-center justify-end gap-2">
              <RequestRatingView
                v-if="isFeedbackAllowed && resource.rating > 0"
                :model-value="resource.rating"
              />
              <MTooltip>
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="neutral-lighter"
                    :shadow="false"
                    :aria-label="t('refresh')"
                    @click="refreshTicket([activeTabKey], true)"
                  >
                    <MIcon name="lucide-refresh-cw" size="md" />
                  </MButton>
                </template>
                {{ t('refresh') }}
              </MTooltip>
              <a
                v-if="resource.mergedRequest"
                target="_blank"
                :href="
                  router.resolve({
                    name: 'support-portal.view-request',
                    params: { id: resource.id },
                    query: { isParentRequest: true },
                  }).href
                "
              >
                <MTag
                  class="cursor-pointer"
                  :closable="false"
                  :style="{ maxWidth: '200px' }"
                  variant="neutral-lighter"
                >
                  {{ t('merged_with_value', { value: resource.parentRequestName }) }}
                </MTag>
              </a>
              <MButton v-if="canReopen" id="reopen-btn" @click="handleReopenTicket">
                {{ t('reopen_module', { module: tc(constants.REQUEST) }) }}
              </MButton>
              <MButton
                v-if="
                  !isTicketClosed &&
                  !isParentRequest &&
                  supportPortalConfigComputed.allowToCloseReq.value
                "
                :id="`close-${constants.REQUEST}`"
                @click="handleCloseTicket"
              >
                {{ t('close_module', { module: tc(constants.REQUEST) }) }}
              </MButton>
              <MButton v-if="showFeedbackButton" id="feedback" @click="isFeedbackDrawerOpen = true">
                {{ t('feedback') }}
              </MButton>
              <!-- ActionMenu is multi-root while its drawers are closed; one wrapper = one flex item -->
              <div class="flex items-center">
                <ActionMenu
                  :module-name="constants.REQUEST"
                  :resource-id="resource.id"
                  :resource="resource"
                />
              </div>
            </div>
            <small v-if="resource.resolvedAt" class="text-neutral mt-1">
              {{
                t('last_resolved_time_with_value', {
                  date: datetime(resource.resolvedAt),
                  relative: timeago(resource.resolvedAt),
                })
              }}
            </small>
          </div>
        </template>

        <!-- Requester tabs — rendered here (not through DetailV2's dynamic
             tabComponent) because the linked-asset/CI tabs bind a different
             module-name than the request itself. -->
        <template #tab-content>
          <!-- Flex column so the conversation fills the scroller and its reply bar docks at the bottom -->
          <div
            v-if="!isActiveTabHiddenByRules"
            :key="tabsRerenderCount"
            class="flex min-h-0 flex-auto flex-col"
          >
            <!-- deleting a reply is technician-only; requesters never get the action -->
            <ConversationContainer
              v-if="activeTabKey === 'work'"
              :resource-id="resource.id"
              :resource="resource"
              :allowed-types="['requestor_to_technician', 'solution']"
              :excluded-types="[]"
              :module-name="constants.REQUEST"
              :can-create="!isParentRequest"
              :is-deletable="false"
            />
            <RequestInformationTab
              v-if="activeTabKey === 'request_information'"
              :resource="resource"
              disabled
            />
            <LinkedAssetTab
              v-if="activeTabKey === 'linked_asset' && isLinkAssetTabAllowed && hasAssetModule"
              :key="activeTabKey"
              :module-name="constants.ASSET"
              :resource-id="resource.id"
              :resource="resource"
              :disabled="isLinkAssetTabDisabled"
              :service-catalog-id="resource.serviceCatalogId"
            />
            <LinkedAssetTab
              v-if="activeTabKey === 'linked_ci' && isLinkCiTabAllowed && hasCmdbModule"
              :key="activeTabKey"
              :module-name="constants.CMDB"
              :resource-id="resource.id"
              :resource="resource"
              :disabled="isLinkCiTabDisabled"
              :service-catalog-id="resource.serviceCatalogId"
            />
            <ApprovalContainer
              v-if="activeTabKey === 'approval'"
              :resource-id="resource.id"
              :resource="resource"
              disabled
              allow-comment-on-approval
              :module-name="constants.REQUEST"
              @refresh="getRequestDetail"
              @refresh-page="getRequestDetail"
            />
            <SignatureContainer
              v-if="activeTabKey === 'signature'"
              :key="activeTabKey"
              :resource-id="resource.id"
              :resource="resource"
              disabled
              :module-name="constants.REQUEST"
              @refresh="getRequestDetail"
              @refresh-page="getRequestDetail"
            />
            <ConversationContainer
              v-if="activeTabKey === 'feedback'"
              :key="activeTabKey"
              :resource-id="resource.id"
              disabled
              :allowed-types="['feedback']"
              :excluded-types="[]"
              :module-name="constants.REQUEST"
              :searchable="false"
              :fetch-fn="fetchLatestFeedback"
            />
            <AuditContainer
              v-if="
                activeTabKey === 'activity' &&
                supportPortalConfigComputed.allowRequesterToViewAuditTrail.value
              "
              :module-name="constants.REQUEST"
              :resource-id="resource.id"
              :created-at="resource.createdAt"
            />
          </div>
        </template>
      </DetailV2>

      <TicketFormEditModal
        v-if="formRulesContext.showEditFormModal"
        popover
        :un-touched-resource="resource"
        :module-name="constants.REQUEST"
        :resource="formRulesContext.updatedResource"
        :open="formRulesContext.showEditFormModal"
        :submit-fn="handleSubmitEditFormFn"
        @cancel="handleCancel"
      />
    </SuggestedFieldValuesProvider>

    <!-- confirm modal for if ticket has secondarytickets and it gets closed -->
    <ConfirmCloseModal
      v-if="showConfirmCloseTicketModal"
      :module-name="constants.REQUEST"
      @confirm="handleUpdate($event, true).finally(() => (showConfirmCloseTicketModal = false))"
      @cancel="showConfirmCloseTicketModal = false"
    />
    <!-- Note required when mandate comment on reopen enabled -->
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded">
      <template #header>
        {{ tc('comment_required_for_changes') }}
      </template>
    </NoteRules>
    <FeedbackFormDrawer
      :resource="resource"
      :is-feedback-drawer-open="isFeedbackDrawerOpen"
      @done="getRequestDetail"
      @handleFeedbackDrawer="handleFeedbackDrawer"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Moment from 'moment'
import { useLicenseComputed } from '@/state/license/helpers'
import { getApi, updateApi, getMergedRequestApi } from '@/modules/ticket/ticket-api'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useStatusComputed, useStatusMethods } from '@/state/status'
import DetailV2 from '@/modules/ticket/components/detail/detail-v2.vue'
import ConversationContainer from '@/components/conversation/v2/conversation-container-v2.vue'
import ConfirmCloseModal from '@/modules/ticket/components/confirm-close-modal.vue'
import RequestRatingView from '@/modules/ticket/components/request-rating-view.vue'
import RequestInformationTab from '@/modules/ticket/components/request-information-tab.vue'
import AuditContainer from '@/components/audit/audit-container.vue'
import {
  useSupportPortalConfigComputed,
  useSupportPortalConfigMethods,
} from '@/state/support-portal-config/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import LinkedAssetTab from '../components/linked-asset-tab/relation-container.vue'
import FeedbackFormDrawer from '../components/feedback-form-drawer.vue'
import { getFeedbackSettings, getLatestFeedback } from '../support-portal-api'
import { getFieldByRequesterAccess } from '../helpers/field-access'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@/data/form-rules'
import TicketFormEditModal from '@/modules/ticket/components/ticket-form-edit-modal.vue'
import ApprovalContainer from '@/components/approval/approval-container.vue'
import SignatureContainer from '@/components/signature/signature-container.vue'
import { searchResourceDigitalSignaturesApi } from '@/modules/digital-signature/digital-signature-api'
import SuggestedFieldValuesProvider from '@/components/providers/suggested-field-value-provider.vue'
import { getGlobalUserApi } from '@/modules/users/users-api'
import { getServiceCatalogApi } from '@/modules/service-catalog/service-catalog-api'
import NoteRules from '@/components/note-rules/note-rules.vue'
import InsertKnowledge from '@/components/conversation/insert-knowledge.vue'
import ActionMenu from '../components/action-menu.vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import { useOpenPanels } from '@/composables/useOpenPanels'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
// AI Chatbot - Page Context
import { usePageContext } from '@/components/ai-chatbot'

defineOptions({
  name: 'RequestDetail',
})

// Rendered as a route page (id from the route) or inside the split-view panel
// (id from DetailPane, no back button).
const props = defineProps({
  resourceId: { type: Number, default: undefined },
  isPage: { type: Boolean, default: true },
  useTransition: { type: Boolean, default: false },
})
// Composables
const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
// Computed from composables
const { user, isPortalLogin } = useAuthComputed()
const { setPanelName } = useOpenPanels()
const formComputed = useFormComputed()
const statusComputed = useStatusComputed()
const statusMethods = useStatusMethods()
const { fetchForm } = useFormMethods()
const supportPortalConfigComputed = useSupportPortalConfigComputed()
const supportPortalConfigMethods = useSupportPortalConfigMethods()
const preferenceComputed = usePreferenceComputed()
const { availableModules } = useLicenseComputed()

// Injections
const formRulesContext = inject('formRulesContext')

// Module name
const moduleName = constants.REQUEST

// Reactive data
const pendingChanges = ref(null)
const loading = ref(false)
const resource = ref({})
const allowRequesterToLinkMyAsset = ref(false)
const allowRequesterToLinkMyCi = ref(false)
const requesterDetails = ref({})
const showConfirmCloseTicketModal = ref(false)
const allowedTabs = ref([])
const activeTabKey = ref('work')
const feedbackData = ref({})
const isFeedbackDrawerOpen = ref(false)
const additionalInfoCount = ref(1)
const tabsRerenderCount = ref(10)
const hasSignatureData = ref(false)
const modulesStore = useModulesStore()

// Computed properties
const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModules.value.indexOf(constants.CMDB) >= 0
})

const canReopen = computed(() => {
  if (
    isTicketClosed.value &&
    supportPortalConfigComputed.allowToReopenClosedReq.value &&
    !isParentRequest.value
  ) {
    if (supportPortalConfigComputed.closedGraceTimeType.value === 'unlimited') {
      return true
    } else {
      return (
        Moment().unix() * 1000 <
        Moment(resource.value.closedAt)
          .add(supportPortalConfigComputed.closedGraceTime.value, 'days')
          .unix() *
          1000
      )
    }
  }
  if (isTicketResolved.value && supportPortalConfigComputed.allowToReopenResolvedReq.value) {
    if (supportPortalConfigComputed.resolvedGraceTimeType.value === 'unlimited') {
      return true
    } else {
      return (
        Moment().unix() * 1000 <
        Moment(resource.value.resolvedAt)
          .add(supportPortalConfigComputed.resolvedGraceTime.value, 'days')
          .unix() *
          1000
      )
    }
  }
  return false
})

const isParentRequest = computed(() => {
  return route.query.isParentRequest
})

const disabled = computed(() => {
  return resource.value.statusId === closeStatusId.value || isParentRequest.value
})
const isFeedbackAllowed = computed(() => {
  const { sendOnClosed, sendOnResolved } = feedbackData.value
  if (supportPortalConfigComputed.allowRequesterToSubmitFeedback.value) {
    if (isTicketClosed.value && sendOnClosed && !isParentRequest.value) {
      return true
    } else if (isTicketResolved.value && sendOnResolved) {
      return true
    }
  }
  return false
})

const closeStatusId = computed(() => {
  if (statusMethods.findStatus) {
    return (statusMethods.findStatus(constants.REQUEST, 'closed') || {}).id
  }
  return undefined
})

const openStatusId = computed(() => {
  if (statusMethods.findStatus) {
    return (statusMethods.findStatus(constants.REQUEST, 'open') || {}).id
  }
  return undefined
})

const resolvedStatusId = computed(() => {
  if (statusMethods.findStatus) {
    return (statusMethods.findStatus(constants.REQUEST, 'resolved') || {}).id
  }
  return undefined
})

const isTicketClosed = computed(() => {
  return resource.value.statusId === closeStatusId.value
})

const isTicketResolved = computed(() => {
  return resource.value.statusId === resolvedStatusId.value
})
const allowedSystemFields = computed(() => {
  const portalFields = getFieldByRequesterAccess(
    formComputed.getPortalFields(moduleName),
    user.value
  )
  return (
    portalFields
      .filter((f) => f.isSystemField)
      .map((f) => f.paramName)
      // refactor requester_email to requester
      .filter((p) => ['requester', 'subject'].indexOf(p) === -1)
  )
})

const allowedSidebarFields = computed(() => {
  return allowedSystemFields.value.filter((c) => c !== 'fileAttachments')
})

const hiddenFields = computed(() => {
  const hiddenFormRulesFields = isFormRulesAvailable.value
    ? Object.keys(formRulesContext.fieldRulesState || {}).filter((key) => {
        return (formRulesContext.fieldRulesState || {})[key].hide
      })
    : []
  return hiddenFormRulesFields
})

const isFormRulesAvailable = computed(() => {
  if (
    moduleName === constants.REQUEST &&
    (formRulesContext.hasTicketFormRules || formRulesContext.hasServiceCatalogFormRules)
  ) {
    return true
  }
  return false
})

const formRulesUserTypeFilter = computed(() => {
  return [userTypeMap['all'], userTypeMap['requester'], userTypeMap['logged_in_user']]
})

// The portal shows relations as the Linked Asset / Linked CI tabs, so a hidden Relation tab hides both.
const relationPortalTabs = ['linked_asset', 'linked_ci']

const isTabHiddenByRules = (tabId) => {
  const state = formRulesContext.fieldRulesState || {}
  return !!(state[tabId]?.hide || (relationPortalTabs.includes(tabId) && state.relation?.hide))
}

const visibleTabs = computed(() =>
  isFormRulesAvailable.value
    ? allowedTabs.value.filter((t) => !isTabHiddenByRules(t.id))
    : allowedTabs.value
)

// When every tab is hidden the watcher below has nowhere to move, so the panel must be gated too.
const isActiveTabHiddenByRules = computed(
  () => isFormRulesAvailable.value && isTabHiddenByRules(activeTabKey.value)
)

// Form rules resolve after the tabs are built, so move off a tab once a rule hides it.
watch(visibleTabs, (tabs) => {
  if (tabs.length && !tabs.some((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = tabs[0].id
  }
})
const isLinkAssetTabAllowed = computed(() => {
  if (resource.value.requestType === 'service_request' && allowRequesterToLinkMyAsset.value) {
    return true
  } else if (
    resource.value.requestType === 'incident' &&
    supportPortalConfigComputed.allowToLinkAsset.value
  ) {
    if (resource.value.requesterId !== user.value.id) {
      return supportPortalConfigComputed.allowToLinkOthersAsset.value
    }
    return true
  }
  return false
})

const isLinkCiTabAllowed = computed(() => {
  if (resource.value.requestType === 'service_request' && allowRequesterToLinkMyCi.value) {
    return true
  } else if (
    resource.value.requestType === 'incident' &&
    supportPortalConfigComputed.allowToLinkCi.value
  ) {
    if (resource.value.requesterId !== user.value.id) {
      return supportPortalConfigComputed.allowToLinkOthersCi.value
    }
    return true
  }
  return false
})
const showFeedbackButton = computed(() => {
  if (
    feedbackData.value.allowOnlyOneFeedback &&
    resource.value.rating > 0 &&
    isFeedbackAllowed.value
  ) {
    return false
  }
  return isFeedbackAllowed.value
})

const isLinkAssetTabDisabled = computed(() => {
  return singleFieldRulesStateFn('linkAssetIds').disable || disabled.value
})

const isLinkCiTabDisabled = computed(() => {
  return singleFieldRulesStateFn('linkCiIds').disable || disabled.value
})

// Functions
const setTabs = () => {
  setTimeout(() => {
    const tabs = [
      {
        id: 'work',
        name: tc('comment', 2),
      },
      ...(isLinkAssetTabAllowed.value &&
      hasAssetModule.value &&
      !singleFieldRulesStateFn('linkAssetIds').hide
        ? [
            {
              id: 'linked_asset',
              name: `${tc('linked_asset', 2)}`,
            },
          ]
        : []),
      ...(isLinkCiTabAllowed.value &&
      hasCmdbModule.value &&
      !singleFieldRulesStateFn('linkCiIds').hide
        ? [
            {
              id: 'linked_ci',
              name: `${tc('linked_ci', 2)}`,
            },
          ]
        : []),
      ...(resource.value.serviceCatalogId
        ? [
            {
              id: 'request_information',
              name: t('request_information'),
            },
          ]
        : []),
      ...(isFeedbackAllowed.value && resource.value.rating
        ? [
            {
              id: 'feedback',
              name: `${tc('feedback')}`,
            },
          ]
        : []),
      ...(supportPortalConfigComputed.allowRequesterToAccestTicketApprovalTab.value &&
      resource.value.approvalStatus &&
      resource.value.approvalStatus !== 'pre_approved'
        ? [
            {
              id: 'approval',
              name: `${tc('approval')}`,
            },
          ]
        : []),
      ...(supportPortalConfigComputed.allowRequesterToAccestTicketSignatureTab.value &&
      hasSignatureData.value
        ? [
            {
              id: 'signature',
              name: `${tc('signature', 2)}`,
            },
          ]
        : []),
      ...(supportPortalConfigComputed.allowRequesterToViewAuditTrail.value
        ? [
            {
              id: 'activity',
              name: tc('audit_trail'),
            },
          ]
        : []),
    ]
    allowedTabs.value = Object.freeze(tabs)
  }, 500)
}

const handleExectuteFormRules = () => {
  if (isFormRulesAvailable.value && Object.keys(resource.value).length) {
    const executeFn = (requesterDetailsData) => {
      formRulesContext.executeFormRules(resource.value, {
        executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
        userTypes: formRulesUserTypeFilter.value,
        eventType: eventTypeMap['load'],
        requesterDetails: requesterDetailsData,
      })
    }
    if (Object.keys(requesterDetails.value).length) {
      executeFn(requesterDetails.value)
    } else {
      getGlobalUserApi(resource.value.requesterId, { archived: true }).then((data) => {
        requesterDetails.value = data
        executeFn(data)
      })
    }
  }
}

// Watchers
watch(() => supportPortalConfigComputed.allowRequesterToSubmitFeedback.value, setTabs, {
  immediate: true,
})
watch(() => allowRequesterToLinkMyAsset.value, setTabs, { immediate: true })
watch(() => allowRequesterToLinkMyCi.value, setTabs, { immediate: true })
watch(
  resource,
  (newValue) => {
    if (newValue) {
      handleExectuteFormRules()
    }
  },
  { immediate: true }
)
watch(isFormRulesAvailable.value, handleExectuteFormRules, { immediate: true })

// Methods
const { ...supportPortalConfigMethodsValues } = supportPortalConfigMethods
const fetchSignatureData = () => {
  hasSignatureData.value = false
  if (
    !resource.value?.id ||
    !supportPortalConfigComputed.allowRequesterToAccestTicketSignatureTab.value
  ) {
    return
  }
  const sigModule = resource.value.serviceCatalogId ? constants.SERVICE_CATALOG : constants.REQUEST
  searchResourceDigitalSignaturesApi(sigModule, resource.value.id, undefined, 1, 0)
    .then(({ items }) => {
      hasSignatureData.value = Array.isArray(items) && items.length > 0
      setTabs()
    })
    .catch(() => {
      hasSignatureData.value = false
      setTabs()
    })
}

const getRequestDetail = () => {
  const apiFn = route.query.isParentRequest ? getMergedRequestApi : getApi
  apiFn(constants.REQUEST, props.resourceId ?? route.params.id, true)
    .then((data) => {
      resource.value = data
      if (!props.isPage) setPanelName(data.id, constants.REQUEST, data.name, data.subject)
      setTabs()
      fetchSignatureData()
      if (data.serviceCatalogId) {
        getServiceCatalogApi(
          data.serviceCatalogId,
          {
            archived: true,
            skipValidate: true,
          },
          isPortalLogin.value
        ).then((serviceCatalogData) => {
          // for asset
          let showLinkAssetTab = serviceCatalogData.allowRequesterToLinkMyAsset
          if (resource.value.requesterId !== user.value.id) {
            showLinkAssetTab = serviceCatalogData.allowToLinkOthersAsset
          }
          allowRequesterToLinkMyAsset.value = showLinkAssetTab
          // for ci
          let showLinkCiTab = serviceCatalogData.allowRequesterToLinkMyCi
          if (resource.value.requesterId !== user.value.id) {
            showLinkCiTab = serviceCatalogData.allowToLinkOthersCi
          }
          allowRequesterToLinkMyCi.value = showLinkCiTab
        })
        formRulesContext.fetchServiceCatalogFormRules(data.serviceCatalogId)
      }
      loading.value = false
    })
    .catch(() => {
      router.replace({ name: '404' })
    })
}

const handleUpdate = (change, forceUpdate = false, checkFormRules = true) => {
  if (Object.keys(change).length) {
    // check form rules
    if (
      checkFormRules &&
      formRulesContext.isFormRuleQualified({
        executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
        userTypes: formRulesUserTypeFilter.value,
        eventType: eventTypeMap['change'],
        triggerFields: Object.keys(change),
      })
    ) {
      formRulesContext.applyFormRules(
        { ...resource.value, ...change },
        {},
        {
          executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
          userTypes: formRulesUserTypeFilter.value,
          eventType: eventTypeMap['change'],
          triggerFields: Object.keys(change),
        }
      )
      return
    }
    if (
      forceUpdate !== true &&
      'statusId' in change &&
      change.statusId === closeStatusId.value &&
      checkFormRules
    ) {
      showConfirmCloseTicketModal.value = true
      return Promise.resolve()
    }
    return updateApi(
      constants.REQUEST,
      {
        id: resource.value.id,
        ...change,
      },
      true
    )
      .then((data) => {
        resource.value = { ...resource.value, ...data }
        return data
      })
      .finally(() => {
        refreshTicket([activeTabKey.value])
      })
  }
  return Promise.resolve()
}
const handleReopenTicket = () => {
  if (supportPortalConfigComputed.mandateCommentToReopenRequest.value) {
    pendingChanges.value = { statusId: openStatusId.value }
    noteDrawer.value.openForm()
  } else {
    handleUpdate({ statusId: openStatusId.value }, false, false)
  }
}

const handleNoteAdded = (data) => {
  return handleUpdate(
    {
      ...data,
      ...pendingChanges.value,
    },
    true,
    false
  ).then(() => {
    noteDrawer.value.closeForm()
    refreshTicket(['work'])
  })
}
const refreshTicket = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  return getApi(moduleName, resource.value.id, isPortalLogin.value)
    .then((ticket) => {
      resource.value = ticket
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      setTabs()
      fetchSignatureData()
      return ticket
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

const handleCloseTicket = () => {
  handleUpdate({ statusId: closeStatusId.value }, false, true)
}

const handleFeedbackDrawer = () => {
  isFeedbackDrawerOpen.value = false
  // Work is listed first, so this lands on it unless a form rule hides it.
  activeTabKey.value = visibleTabs.value[0]?.id ?? 'work'
}
const handleEditSubject = () => {
  formRulesContext.handleShowEditFormModal(resource.value)
}

const fetchLatestFeedback = (limit, offset) => {
  return getLatestFeedback(constants.REQUEST, resource.value.id, limit, offset)
}
const handleSubmitEditFormFn = (change) => {
  return handleUpdate(change, false, false).then(() => {
    formRulesContext.handleHideEditFormModal()
    formRulesContext.setInitState()
    handleExectuteFormRules()
    additionalInfoCount.value++
  })
}

const handleCancel = () => {
  formRulesContext.handleHideEditFormModal()
  formRulesContext.setInitState()
  handleExectuteFormRules()
}

const isRequiredFn = (paramName) => {
  const fields = formComputed.forms.value[moduleName].form.fields
  const currentField = (fields || []).find((f) => f.paramName === paramName)
  const formRulesMandatoryField = isFormRulesAvailable.value
    ? (formRulesContext.fieldRulesState || {})[paramName]?.mandatory
    : false
  if (isPortalLogin.value) {
    return (currentField || {}).requesterRequired || formRulesMandatoryField
  } else {
    return (currentField || {}).required || formRulesMandatoryField
  }
}

const singleFieldRulesStateFn = (paramName) => {
  if (!paramName) {
    return {}
  }
  const fields = formComputed.forms.value[moduleName].form.fields
  const currentField = (fields || []).find((f) => f.paramName === paramName)
  if (isPortalLogin.value) {
    const prepairedRuleState = {
      ...(formRulesContext.fieldRulesState || {}),
      [paramName]: {
        ...((formRulesContext.fieldRulesState || {})[paramName] || {}),
        disable: ['linkAssetIds', 'linkCiIds'].includes(paramName)
          ? ((formRulesContext.fieldRulesState || {})[paramName] || {}).disable
          : !(currentField || {}).requesterCanEdit ||
            ((formRulesContext.fieldRulesState || {})[paramName] || {}).disable,
      },
    }
    return (prepairedRuleState || {})[paramName] || {}
  } else {
    return (formRulesContext.fieldRulesState || {})[paramName] || {}
  }
}

// Template refs
const noteDrawer = ref(null)

// AI Page Context for contextual AI assistance
const { setPageContext, clearPageContext, setRouteContext } = usePageContext()

// activeTabKey is a trigger, not a payload field.
watch(
  [resource, activeTabKey],
  () => {
    if (resource.value?.id) {
      setPageContext({
        moduleName: constants.REQUEST,
        id: resource.value.name || resource.value.id,
        // Always set: setPageContext merges, so omitting it keeps the previous
        // record's id. null is stripped by contextForApi.
        serviceCatalogId: resource.value.serviceCatalogId || null,
        requestType: resource.value.serviceCatalogId ? 'service_request' : 'incident',
      })
    }
  },
  { immediate: true, deep: true }
)

// Lifecycle hooks
onMounted(() => {
  // Set route context for AI
  setRouteContext(route)

  getFeedbackSettings().then((data) => {
    feedbackData.value = data
  })
  getRequestDetail()
})

// Clear page context when leaving the page
onBeforeUnmount(() => {
  clearPageContext()
})
</script>

<style lang="less" scoped>
.bordered-bottom {
  border-bottom: 1px solid var(--border-color);
}
</style>
