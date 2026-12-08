<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
    :skeleton-props="{ description: true, body: 'conversation', navigation: false }"
  >
    <SuggestedFieldValuesProvider :resource-list="[resource]" :module-name="Constants.CHANGE">
      <DetailV2
        v-if="resource.id"
        is-portal
        :portal-panels="['properties', 'activity', 'notifications']"
        :resource="resource"
        :module-name="moduleName"
        :update-api="handleUpdate"
        :disabled="true"
        :is-ticket-closed="true"
        :change-stage="changeStage"
        :allowed-tabs="visibleTabs"
        :active-tab-key="activeTabKey"
        @update:active-tab-key="activeTabKey = $event"
      >
        <template #before-title>
          <FlotoBackButton
            v-if="isPage"
            :to="modulesStore.getModuleRoute('support-portal', 'my-changes')"
            class="text-neutral-light mx-2 mt-1"
          />
        </template>

        <template #actions>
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
        </template>

        <template #tab-content>
          <component
            :is="tabComponent"
            :key="activeTabKey"
            :disabled="activeTabKey !== 'work'"
            :resource-id="resource.id"
            :watcher="resource.watcher"
            :group-id="resource.groupId"
            :module-name="moduleName"
            :resource="resource"
            :update-api="handleUpdate"
            v-bind="tabComponentProps"
            @relation-added="handleRelationCount"
            @relation-removed="handleRelationRemoved"
            @refresh-page="refreshPage"
            @refresh="refreshTicket"
          />
        </template>
      </DetailV2>
    </SuggestedFieldValuesProvider>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
    <!-- confirm modal for if ticket has secondarytickets and it gets closed -->
    <NoteRules ref="noteDrawer" :create-fn="handleNoteAdded" />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onMounted, h, defineAsyncComponent, inject } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { stageConstants } from '@/utils/status'
import { useAuthComputed } from '@/state/auth/helpers'
import { useOpenPanels } from '@/composables/useOpenPanels'
import { useFormComputed, useFormMethods } from '@/state/form'
import { useStatusComputed, useStatusMethods } from '@/state/status'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import ConversationContainer from '@/components/conversation/v2/conversation-container-v2.vue'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const TaskContainer = defineAsyncComponent(() => import('@/components/task/task-container.vue'))
const RelationContainer = defineAsyncComponent(
  () => import('@/components/relation/relation-container.vue')
)
import { getRelationCountApi } from '@/components/relation/relation-api'
const ApprovalContainer = defineAsyncComponent(
  () => import('@/components/approval/approval-container.vue')
)
const SignatureContainer = defineAsyncComponent(
  () => import('@/components/signature/signature-container.vue')
)
import { searchResourceDigitalSignaturesApi } from '@/modules/digital-signature/digital-signature-api'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config/helpers'
import NoteRules from '@/components/note-rules/note-rules.vue'
import { getChangeDetailsApi } from '../support-portal-api'
import DetailV2 from '@/modules/ticket/components/detail/detail-v2.vue'
const ChangeActivityTab = defineAsyncComponent(
  () => import('@/modules/ticket/components/change-activity-tab.vue')
)
import { getDisabledTabsForStage } from '@/modules/ticket/components/helpers/change-stage-tabs'
import { updateApi } from '@/modules/ticket/ticket-api'
import SuggestedFieldValuesProvider from '@/components/providers/suggested-field-value-provider.vue'
import { executionTypeMap, userTypeMap, eventTypeMap } from '@/data/form-rules'
import { getGlobalUserApi } from '@/modules/users/users-api'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'ChangeDetailView',
})

// Props
const props = defineProps({
  useTransition: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  // Set by the split-view DetailPane; a route page reads the id from the route.
  resourceId: { type: Number, default: undefined },
  isPage: { type: Boolean, default: true },
})
// Composables
const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const modulesStore = useModulesStore()

// Computed from composables
const { user, isPortalLogin } = useAuthComputed()
const { setPanelName } = useOpenPanels()
const formComputed = useFormComputed()
const statusComputed = useStatusComputed()
const statusMethods = useStatusMethods()
const { fetchForm } = useFormMethods()
const customRulesComputed = useCustomRulesComputed()
const supportPortalConfigComputed = useSupportPortalConfigComputed()
const formRulesContext = inject('formRulesContext', { fieldRulesState: {} })

// Module name and resource ID
const resourceId = props.resourceId ?? route.params.id
const moduleName = Constants.CHANGE

// Reactive data
const resource = ref({})
const activeTabKey = ref('change_activity')
const tabsRerenderCount = ref(1)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
const changeStage = ref(undefined)
const relationCount = ref(0)
const hasSignatureData = ref(false)
const requesterDetails = ref({})

// Computed properties
const closeStatusId = computed(() => {
  if (statusMethods.findStatus) {
    return (statusMethods.findStatus(moduleName, 'closed', 'close') || {}).id
  }
  return undefined
})

const openStatusId = computed(() => {
  if (statusMethods.findStatus) {
    if (resource.value.prevStatusId) {
      return resource.value.prevStatusId
    }
    return statusMethods.findStatus(moduleName, 'in progress', stageConstants.PLANNING).id
  }
  return undefined
})

const resolveStatusId = computed(() => {
  if (statusMethods.findStatus) {
    return statusMethods.findStatus(moduleName, 'resolved').id
  }
  return undefined
})
const singleFieldRulesStateFn = (paramName) =>
  (formRulesContext.fieldRulesState || {})[paramName] || {}

const isFormRulesAvailable = computed(() => !!formRulesContext.hasTicketFormRules)

const isTabHiddenByRules = (tabId) =>
  isFormRulesAvailable.value && !!singleFieldRulesStateFn(tabId).hide

const visibleTabs = computed(() => allowedTabs.value.filter((t) => !isTabHiddenByRules(t.id)))

// Same load-rule scope as the portal request detail: edit-time rules, requester-facing users.
const executeLoadFormRules = () => {
  if (!isFormRulesAvailable.value || !resource.value.id) return
  const run = (requester) =>
    formRulesContext.executeFormRules(resource.value, {
      executionTypes: [executionTypeMap['create_and_edit'], executionTypeMap['edit']],
      userTypes: [userTypeMap['all'], userTypeMap['requester'], userTypeMap['logged_in_user']],
      eventType: eventTypeMap['load'],
      requesterDetails: requester,
    })
  const requesterId = resource.value.requesterId
  if (!requesterId || requesterDetails.value.id === requesterId) {
    run(requesterDetails.value)
    return
  }
  getGlobalUserApi(requesterId, { archived: true }).then((data) => {
    requesterDetails.value = data
    run(data)
  })
}

// Rules load asynchronously in the provider, so run once both the ticket and the rules exist.
watch([resource, isFormRulesAvailable], executeLoadFormRules)

const tabComponent = computed(() => {
  return (visibleTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (visibleTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

// Form rules resolve after the tabs are built, so move off a tab once a rule hides it.
watch(visibleTabs, (tabs) => {
  if (tabs.length && !tabs.some((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = tabs[0].id
  }
})

const isTicketResolve = computed(() => {
  return props.disabled || resource.value.statusId === resolveStatusId.value
})

const isTicketClosed = computed(() => {
  return resource.value.statusId === closeStatusId.value
})

// Methods
const fetchSignatureData = () => {
  hasSignatureData.value = false
  if (
    !resource.value?.id ||
    !supportPortalConfigComputed.allowRequesterToAccestTicketSignatureTab.value
  ) {
    return
  }
  searchResourceDigitalSignaturesApi(moduleName, resource.value.id, undefined, 1, 0)
    .then(({ items }) => {
      hasSignatureData.value = Array.isArray(items) && items.length > 0
      setTabs()
    })
    .catch(() => {
      hasSignatureData.value = false
      setTabs()
    })
}

const getTicket = () => {
  loading.value = true
  resource.value = {}
  return getChangeDetailsApi(resourceId)
    .then((ticket) => {
      loading.value = false
      resource.value = ticket
      if (!props.isPage) setPanelName(ticket.id, moduleName, ticket.name, ticket.subject)
      changeStage.value = (statusMethods.findStatusFromId(moduleName, ticket.statusId) || {}).stage
      setTabs()
      fetchSignatureData()
      return ticket
    })
    .catch((e) => {
      if (e.response.status === 404) {
        router.replace({ name: '404' })
      }
      error.value = e
      loading.value = false
    })
}

// Watchers
watch(() => resourceId, getTicket, { immediate: true })

// Lifecycle hooks
onMounted(() => {
  getRelationModuleCount()
})

// Methods
const getRelationModuleCount = () => {
  return getRelationCountApi(moduleName, resourceId).then((data) => {
    Object.values(data).filter((value) => {
      relationCount.value = relationCount.value + value
    })
    setTabs()
  })
}

const handleRelationCount = () => {
  relationCount.value = 0
  getRelationModuleCount()
}

const handleRelationRemoved = () => {
  relationCount.value = 0
  getRelationModuleCount()
}

const workTab = () => {
  const work = { id: 'work' }
  work.name = tc('collaboration')
  work.component = ConversationContainer
  work.componentProps = {
    stickySearch: true,
    alwaysEditable: true,
    offsetTop: 38,
    allowedTypes: ['note', 'collaborate'],
    excludedTypes: [],
    isDeletable: !isTicketClosed.value,
  }
  return work
}
const setTabs = (activeModule = undefined) => {
  let tabs = [
    {
      id: 'change_activity',
      name: tc('planning'),
      component: ChangeActivityTab,
      componentProps: {
        changeStage: changeStage.value,
        singleFieldRulesStateFn,
      },
    },
    {
      ...workTab(),
    },
    {
      id: 'task',
      name: tc('task', 2),
      component: TaskContainer,
      componentProps: { stickySearch: true, offsetTop: 38 },
    },
    ...(supportPortalConfigComputed.allowRequesterToAccestTicketApprovalTab.value
      ? [
          {
            id: 'approval',
            name: tc('approval', 2),
            component: ApprovalContainer,
          },
        ]
      : []),
    ...(supportPortalConfigComputed.allowRequesterToAccestTicketSignatureTab.value &&
    hasSignatureData.value
      ? [
          {
            id: 'signature',
            name: tc('signature', 2),
            component: SignatureContainer,
          },
        ]
      : []),
    // Only once there is something to show, as the technician detail does.
    // Work log and notifications live in the sidebar rail panels, not tabs.
    ...(relationCount.value > 0
      ? [
          {
            id: 'relation',
            name: tc('relation', 2),
            count: relationCount.value,
            component: RelationContainer,
            componentProps: {
              defaultActive: activeModule,
              stickySearch: true,
              offsetTop: 38,
              disabled: true,
            },
          },
        ]
      : []),
  ]
  if (
    (!resource.value.approvalStatus || resource.value.approvalStatus === 'pre_approved') &&
    'showApprovalTab' in resource.value &&
    !resource.value.showApprovalTab
  ) {
    tabs = tabs.filter((t) => t.id !== 'approval')
  }
  const disabledKeys = getDisabledTabsForStage(changeStage.value)
  tabs = tabs.map((t) => {
    return {
      ...t,
      componentProps: {
        ...(t.componentProps || {}),
        // disabled: disabledKeys.indexOf(t.id) >= 0,
      },
    }
  })
  allowedTabs.value = Object.freeze(tabs)
}
const renderTabWithIcon = (text, iconClass) => {
  return h('div', { class: 'flex items-center' }, [
    h('MIcon', {
      name: iconClass,
      size: 'lg',
      class: 'mr-1',
    }),
    h('span', {}, [text]),
  ])
}

const noteDrawer = ref(null)

const handleNoteAdded = (data) => {
  return handleUpdate(
    {
      ...data,
    },
    true
  ).then(() => {
    noteDrawer.value.closeForm()
    refreshTicket(['work'])
  })
}

const refreshPage = () => {
  loading.value = true
  activeTabKey.value = isTabHiddenByRules('change_activity')
    ? (visibleTabs.value[0]?.id ?? 'change_activity')
    : 'change_activity'
  refreshTicket()
}

const refreshTicket = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  return getChangeDetailsApi(resourceId)
    .then((ticket) => {
      resource.value = ticket
      changeStage.value = (statusMethods.findStatusFromId(moduleName, ticket.statusId) || {}).stage
      relationCount.value = 0
      getRelationModuleCount()
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      setTabs()
      fetchSignatureData()
      if (
        reRenderTabs &&
        reRenderTabs.indexOf('approval') >= 0 &&
        visibleTabs.value.find((t) => t.id === 'approval') &&
        activeTabKey.value !== 'approval'
      ) {
        activeTabKey.value = 'approval'
      }
      return ticket
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

const handleUpdate = (change, forceUpdate = false) => {
  if (Object.keys(change).length) {
    return updateApi(
      moduleName,
      {
        id: resource.value.id,
        ...change,
      },
      true
    ).then((data) => {
      resource.value = { ...resource.value, ...data }
      return data
    })
  }
  return refreshTicket(['approval'])
}
</script>
