<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
  >
    <SoftwareLicenseDetailV2
      v-if="softwareLicense.id"
      :resource="softwareLicense"
      :module-name="moduleName"
      :disabled="disabled"
      :update-api="update"
      :allowed-tabs="enabledTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabsRerenderCount"
      :license-type="licenseType"
      :product-name="productName"
      v-bind="{ ...attrs }"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @refresh="refreshSoftwareLicense"
    >
      <template #before-title>
        <FlotoBackButton
          v-if="isPage"
          :to="backLink || '/software-license'"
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
                @click="refreshSoftwareLicense([activeTabKey])"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <ComplianceSettingBtn :update-api="update" :resource="softwareLicense" />
          <slot name="action-after" />
        </slot>
      </template>
    </SoftwareLicenseDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
  </FlotoContentLoader>
</template>

<script setup>
import { defineAsyncComponent, ref, computed, watch, onMounted, useAttrs } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useFormMethods } from '@/state/form/helpers'
import SoftwareLicenseDetailV2 from './detail/detail-v2.vue'
import ComplianceSettingBtn from './compliance-setting-btn.vue'
import LicenseOverview from './overview/license-overview.vue'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const AllocatedAssetTab = defineAsyncComponent(() => import('./allocated-asset-tab.vue'))
const AllocatedUserTab = defineAsyncComponent(() => import('./allocated-user-tab.vue'))
const LicenseInstallationTab = defineAsyncComponent(() => import('./license-installation-tab.vue'))
const AttachmentTab = defineAsyncComponent(() => import('./attachment-tab.vue'))
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
import {
  getSoftwareLicenseApi,
  updateSoftwareLicenseApi,
  deleteSoftwareLicenseApi,
} from '../software-license-api'
import { getSoftwareLicenseTypeApi } from '@/modules/asset-management/api/software-license-type-api'
import { getProductCatalogsApi } from '@/modules/asset-management/api/product-catalog-api'
import { licenseTypeSystemNameMap } from '../helpers/license-type.js'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import datetime from '@/filters/datetime'

defineOptions({ name: 'SoftwareLicenseDetail', inheritAttrs: false })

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

const router = useRouter()
const attrs = useAttrs()
const { t, tc } = useI18n()
const { fetchForm } = useFormMethods()

const softwareLicense = ref({})

const activeTabKey = ref('overview')
const tabsRerenderCount = ref(1)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
const licenseType = ref({})
// The record carries only the product id; the meta bar wants its name.
const productName = ref('')

// Labels the split-view tab and fills its hover card: type, product, expiry.
function mapPanelTabInfo(r) {
  return {
    meta: {
      entries: [
        licenseType.value.name && { key: 'type', prefix: t('type'), label: licenseType.value.name },
        productName.value && { key: 'product', prefix: tc('product'), label: productName.value },
        {
          key: 'expiry',
          prefix: t('expiry'),
          label: r.expiryDate ? datetime(r.expiryDate, undefined, false) : t('never'),
        },
      ].filter(Boolean),
    },
  }
}

usePanelTabInfo(() => props.moduleName, softwareLicense, mapPanelTabInfo)

const enabledTabs = computed(() => allowedTabs.value.filter((t) => !t?.disabled))

const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

const setTabs = () => {
  const userLicenses = [
    licenseTypeSystemNameMap.SINGLE_USER,
    licenseTypeSystemNameMap.VOLUME_USERS,
    licenseTypeSystemNameMap.UNLIMITED_USERS,
  ]
  const isUserLicense = userLicenses.indexOf(licenseType.value.systemName) >= 0

  // License Info is a card on the Overview and Notes a sidebar panel, as the
  // prototype lays them out; every other legacy tab keeps its place.
  const tabs = [
    { id: 'overview', name: tc('overview'), component: LicenseOverview },
    isUserLicense
      ? {
          id: 'user_allocation',
          name: `${t('user_allocation')}`,
          component: AllocatedUserTab,
          componentProps: { alwaysEditable: true, stickySearch: true, offsetTop: 38 },
        }
      : {
          id: 'allocation',
          name: `${tc('allocation')}`,
          component: AllocatedAssetTab,
          componentProps: { alwaysEditable: true, stickySearch: true, offsetTop: 38 },
        },
    ...(isUserLicense
      ? []
      : [
          {
            id: 'license_installation',
            name: `${tc('installation')}`,
            component: LicenseInstallationTab,
          },
        ]),
    { id: 'attachment', name: `${tc('attachment')}`, component: AttachmentTab },
    { id: 'activity', name: tc('audit_trail'), component: AuditContainer },
  ]
  allowedTabs.value = Object.freeze(tabs)
}

// Allocation and installation tabs swap with the license type, which can strand
// the user on a tab that no longer exists.
const ensureActiveTabExists = () => {
  const tabs = enabledTabs.value
  if (tabs.length && !tabs.some((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = tabs[0].id
  }
}

const resolveLicenseType = (licenceTypeId) => {
  if (!licenceTypeId) {
    licenseType.value = {}
    setTabs()
    return Promise.resolve()
  }
  return getSoftwareLicenseTypeApi(licenceTypeId).then((type) => {
    licenseType.value = type
    setTabs()
    ensureActiveTabExists()
  })
}

const resolveProductName = () => {
  const id = softwareLicense.value.productId
  if (!id) {
    productName.value = ''
    return Promise.resolve()
  }
  return getProductCatalogsApi({ ids: [id] }, 1, 0, { archived: true })
    .then(({ items }) => {
      productName.value = (items[0] || {}).text || ''
    })
    .catch(() => {
      productName.value = ''
    })
}

const getSoftwareLicense = () => {
  loading.value = true
  return getSoftwareLicenseApi(props.resourceId)
    .then((data) => {
      loading.value = false
      softwareLicense.value = data
      emit('resource', data)
      resolveLicenseType(data.licenceTypeId)
      resolveProductName()
      return data
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace({ name: 'software-license' })
    })
}

const refreshSoftwareLicense = (reRenderTabs = undefined) => {
  loading.value = true
  return getSoftwareLicenseApi(props.resourceId)
    .then((data) => {
      // Against the loaded type, not the record: update() has already merged the
      // new id into the record by the time it asks for this refresh.
      const typeChanged = (data.licenceTypeId || undefined) !== licenseType.value.id
      softwareLicense.value = data
      // The type decides the tab set and the Overview counters; the legacy page
      // kept the stale one until a reload.
      if (typeChanged) resolveLicenseType(data.licenceTypeId)
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabsRerenderCount.value += 1
      }
      if (
        reRenderTabs &&
        reRenderTabs.indexOf('allocation') >= 0 &&
        allowedTabs.value.find((t) => t.id === 'allocation') &&
        activeTabKey.value !== 'allocation'
      ) {
        activeTabKey.value = 'allocation'
      }
      return data
    })
    .finally(() => {
      loading.value = false
    })
}

const update = (change) => {
  if (Object.keys(change).length) {
    return updateSoftwareLicenseApi({ id: softwareLicense.value.id, ...change }).then((data) => {
      softwareLicense.value = { ...softwareLicense.value, ...data }
      if (props.onChange) props.onChange(data)
      // The refresh also re-resolves the license type, which rebuilds the tabs.
      if ('licenceTypeId' in change) {
        refreshSoftwareLicense()
      }
      return data
    })
  }
  return refreshSoftwareLicense(['asset'])
}

const handleArchiveSoftwareLicense = () => {
  deleteSoftwareLicenseApi(softwareLicense.value.id).then(() => emit('delete'))
}

watch(
  () => props.resourceId,
  () => {
    getSoftwareLicense()
  },
  { immediate: true }
)

onMounted(() => {
  setTabs()
  fetchForm(props.moduleName)
})
</script>
