<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
  >
    <ContractDetailV2
      v-if="contract.id"
      :resource="contract"
      :module-name="moduleName"
      :disabled="isContractCancelled"
      :update-api="update"
      :allowed-tabs="enabledTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      :vendor-name="vendorName"
      :contract-type-name="contractTypeName"
      :notification-watcher="emailNotificationDefaultData"
      v-bind="{ ...$attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @relation-added="handleRelationCount"
      @relation-removed="handleRelationRemoved"
      @refresh="refreshContract"
    >
      <!-- Nothing in the panel: its own tab strip carries the way back, and the
           default slot belongs to the tab region below. -->
      <template v-slot:before-title>
        <FlotoBackButton
          v-if="isPage"
          :to="backLink || getModuleRoute('contract', '')"
          class="text-neutral-light mr-2 mt-1"
        />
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
                @click="refreshContract([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <RenewContractBtn
            v-if="!isContractCancelled && !contract.renewedStatus"
            :contract="contract"
            @refresh="refreshContract"
          />
          <ActionMenu
            :contract="contract"
            :module-name="moduleName"
            :disabled="isContractCancelled"
            :update-api="update"
            @archive="handleArchiveContract"
            @update="update"
            @refresh="refreshContract"
            @signature-sent="() => refreshContract(['signature'])"
          />
          <slot name="action-after" />
        </slot>
      </template>
      <!-- A caller can replace the whole tab region (as my-approval does for
           purchase); without one, the shell keeps its built-in tabs. -->
      <template v-if="$slots.default" v-slot:tabs>
        <slot :contract="contract" />
      </template>
    </ContractDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onMounted, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useContractTypeComputed } from '@/state/contract-type/helpers'
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
const RelationContainer = defineAsyncComponent(
  () => import('@/components/relation/relation-container.vue')
)
import { getRelationCountApi } from '@/components/relation/relation-api'
import { getApi, updateApi, deleteApi } from '../contracts-api'
import ActionMenu from './action-menu.vue'
import ContractDetailV2 from './detail/detail-v2.vue'
import ContractOverview from './overview/contract-overview.vue'
const RenewalContractsTab = defineAsyncComponent(() => import('./renewal-contracts-tab.vue'))
const ChildContractsTab = defineAsyncComponent(() => import('./child-contracts-tab.vue'))
import RenewContractBtn from './renew-contract-btn.vue'
const SignatureContainer = defineAsyncComponent(
  () => import('@/components/signature/signature-container.vue')
)
import { searchResourceDigitalSignaturesApi } from '@/modules/digital-signature/digital-signature-api'
import { useFormMethods } from '@/state/form/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import datetime from '@/filters/datetime'
import { contractStatusColor } from '@/modules/contracts/helpers/options-map'

defineOptions({
  name: 'ContractDetail',
  inheritAttrs: false,
})

const props = defineProps({
  moduleName: { type: String, required: true },
  useTransition: { type: Boolean, default: false },
  resourceId: { type: [String, Number], required: true },
  onChange: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  // false inside the shared list+detail split panel, whose own tab strip already
  // carries a close action — a page-level back button would conflict with it.
  isPage: { type: Boolean, default: true },
})

const emit = defineEmits(['delete', 'resource'])

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()
const { technicianOptions } = useTechnicianComputed()
const { contractTypeOptions } = useContractTypeComputed()
const { getModuleRoute } = useModulesStore()
const { fetchForm } = useFormMethods()
const { myAllowedModules } = usePreferenceComputed()

const contract = ref({})
const activeTabKey = ref(route.query.activeTab || 'overview')
const tabsRerenderCount = ref(1)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
// Per-module counts feed the Overview's related-record chips; the sum decides
// whether the Relations tab is shown at all.
const relationCountByModule = ref({})
const relationCount = computed(() =>
  Object.values(relationCountByModule.value).reduce((sum, count) => sum + Number(count), 0)
)
const hasSignatureData = ref(false)
// displayName is pending on the backend; until then only the code shows.
const vendorName = computed(() => {
  const { name, displayName } = contract.value.vendorInfo || {}
  return [name, displayName].filter(Boolean).join(': ')
})

const isContractCancelled = computed(() => {
  return props.disabled || contract.value.contractStatus === 'cancelled'
})

// The store keeps picker-shaped options ({ key, text }), not raw records.
const contractTypeName = computed(
  () =>
    (contractTypeOptions.value.find((type) => type.key === contract.value.contractTypeId) || {})
      .text || ''
)

// Labels the split-view tab and fills its hover card: status, type, end date.
const CONTRACT_STATUS_COLOR = contractStatusColor()
function mapPanelTabInfo(r) {
  return {
    meta: {
      entries: [
        r.contractStatus && {
          key: 'status',
          label: tc(r.contractStatus),
          color: CONTRACT_STATUS_COLOR[r.contractStatus],
        },
        contractTypeName.value && { key: 'type', prefix: t('type'), label: contractTypeName.value },
        r.activationEndTime && {
          key: 'end_date',
          prefix: t('end_date'),
          label: datetime(r.activationEndTime, undefined, false),
        },
      ].filter(Boolean),
    },
  }
}

usePanelTabInfo(() => props.moduleName, contract, mapPanelTabInfo)

const enabledTabs = computed(() => allowedTabs.value.filter((tab) => !tab?.disabled))

const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

const assigneeEmail = computed(() => {
  if (contract.value.technicianId) {
    return ((technicianOptions.value || []).find((t) => t.id === contract.value.technicianId) || {})
      .email
  }
  return undefined
})

const vendorEmail = computed(() => {
  if (contract.value.vendorId && contract.value.vendorInfo) {
    return contract.value.vendorInfo.email
  }
  return undefined
})

// Pre-fills a new email from the sidebar's Notifications panel, as the legacy
// Notifications tab did.
const emailNotificationDefaultData = computed(() => {
  return {
    emails: [assigneeEmail.value, vendorEmail.value].filter(Boolean),
    content: `${contract.value.name}: ${contract.value.subject}`,
  }
})

const canViewSignatures = computed(
  () =>
    myAllowedModules.value.includes(`${props.moduleName}.digital_signature.view`) ||
    myAllowedModules.value.includes(`${props.moduleName}.digital_signature.manage`)
)

const fetchSignatureAndSetTabs = () => {
  if (!contract.value?.id || !canViewSignatures.value) {
    setTabs()
    return Promise.resolve()
  }
  hasSignatureData.value = false
  return searchResourceDigitalSignaturesApi(props.moduleName, contract.value.id, undefined, 1, 0)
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

const getRelationModuleCount = () => {
  return getRelationCountApi(props.moduleName, props.resourceId).then((data) => {
    relationCountByModule.value = data || {}
    setTabs()
    // Removing the last relation drops the tab from under the user.
    ensureActiveTabExists()
  })
}

// Adding from the header: land the user on the result. The tab is hidden while
// the count is zero, so this waits for the refetch that rebuilds the tab list.
const handleRelationCount = () => {
  return getRelationModuleCount().then(() => {
    if (!enabledTabs.value.some((t) => t.id === 'relation')) return
    activeTabKey.value = 'relation'
    // Remounts the tab body too, in case the user was already on Relations.
    tabsRerenderCount.value = tabsRerenderCount.value + 1
  })
}

const handleRelationRemoved = () => {
  getRelationModuleCount()
}

const setTabs = () => {
  const tabs = [
    {
      id: 'overview',
      name: tc('overview'),
      component: ContractOverview,
      componentProps: {
        vendorName: vendorName.value,
        contractTypeName: contractTypeName.value,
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
        stickySearch: true,
        offsetTop: 38,
        relationCountByModule: relationCountByModule.value,
      },
    },
    {
      id: 'renewal',
      name: tc('renewal', 2),
      component: RenewalContractsTab,
      componentProps: {
        stickySearch: true,
        offsetTop: 38,
      },
    },
    {
      id: 'child_contract',
      name: tc('child_contract', 2),
      component: ChildContractsTab,
      componentProps: {
        stickySearch: true,
        offsetTop: 38,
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
  // The Overview's chips only link to tabs that exist for this contract.
  tabs[0].componentProps.visibleTabIds = tabs.filter((t) => !t.disabled).map((t) => t.id)
  allowedTabs.value = Object.freeze(tabs)
}

// A tab can disappear from the rebuilt set (signature tab after its last signer is
// deleted), which would strand the user on an empty tab.
const ensureActiveTabExists = () => {
  const tabs = enabledTabs.value
  if (tabs.length && !tabs.some((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = tabs[0].id
  }
}

const getContract = () => {
  loading.value = true
  contract.value = {}
  return getApi(props.resourceId)
    .then((data) => {
      loading.value = false
      contract.value = data
      emit('resource', data)
      getRelationModuleCount()
      return fetchSignatureAndSetTabs().then(() => data)
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace(
        getModuleRoute('contract', '', {
          params: { contractType: route.params.contractType },
        })
      )
    })
}

const refreshContract = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  return getApi(props.resourceId)
    .then((data) => {
      contract.value = data
      getRelationModuleCount()
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value = tabsRerenderCount.value + 1
      }
      return fetchSignatureAndSetTabs().then(() => {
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

const update = (change) => {
  if (Object.keys(change).length) {
    return updateApi({
      id: contract.value.id,
      type: contract.value.type,
      ...change,
    }).then((data) => {
      contract.value = { ...contract.value, ...data }
      if (props.onChange) {
        props.onChange(data)
      }
      // The Overview reads vendor and contract type through setTabs' snapshot, so
      // a save from the sidebar or edit drawer must rebuild it or those cards go stale.
      setTabs()
      return data
    })
  }
  return refreshContract()
}

const handleArchiveContract = () => {
  deleteApi(contract.value.id).then(() => emit('delete'))
}

watch(() => props.resourceId, getContract, { immediate: true })

onMounted(() => {
  setTabs()
  fetchForm(props.moduleName)
})
</script>
