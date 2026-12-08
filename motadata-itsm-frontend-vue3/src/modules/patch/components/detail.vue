<template>
  <FlotoContentLoader
    classes="h-100"
    :transition="useTransition ? undefined : 'none'"
    :loading="loading"
    skeleton="detail-v2"
  >
    <PatchDetailV2
      v-if="patch.id"
      :disabled="disabled"
      :resource="patch"
      :module-name="moduleName"
      :source-view="sourceView"
      :update-api="update"
      :allowed-tabs="allowedTabs"
      :active-tab-key="activeTabKey"
      :tab-component="tabComponent"
      :tab-component-props="tabComponentProps"
      :tab-render-key="tabRenderKey"
      @update:active-tab-key="activeTabKey = $event"
      @update:model-value="update"
      @refresh="refreshPatch"
      @edit="handleEditSubject"
    >
      <template v-slot:before-title>
        <FlotoBackButton
          v-if="isPage"
          :to="backLink || defaultBackLink"
          class="text-neutral-light mr-2 mt-1"
        />
        <span v-else><slot /></span>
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
                @click="refreshPatch([activeTabKey], true)"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ t('refresh') }}
          </MTooltip>
          <div
            v-if="showPublishBtn || showApproveBtn || showDeclineBtn"
            class="flex items-center gap-2"
          >
            <MButton
              v-if="showPublishBtn"
              id="patch-publish-btn"
              variant="primary"
              @click="handlePublishPatch"
            >
              {{ t('publish') }}
            </MButton>
            <PatchApproveBtn
              v-if="showApproveBtn"
              :handle-approve-fn="handleApproveFn"
              @refresh="refreshPatch"
            />
            <PatchDeclineBtn
              v-if="showDeclineBtn"
              :handle-decline-fn="handleDeclineFn"
              @refresh="refreshPatch"
            />
          </div>
          <ActionMenu
            v-if="allowActionMenu"
            :patch="patch"
            :module-name="moduleName"
            :disabled="disabled"
            :update-api="update"
            @archive="handleArchive"
            @update="update"
            @refresh="refreshPatch"
          />
          <slot name="action-after" />
        </slot>
      </template>
    </PatchDetailV2>
    <FlotoLoadError
      v-if="error"
      class="flex-1"
      :authorization-error="error.response && error.response.status === 403"
    />
    <ConfirmPublishPatchModal
      v-if="showConfirmPublishPatchModal"
      :patch="patch"
      @confirm="handleConfirmPublish"
      @cancel="showConfirmPublishPatchModal = false"
    >
      <template v-slot:message>
        {{ __t('you_want_to_publish_patch') }}
      </template>
    </ConfirmPublishPatchModal>
    <FlotoDrawerForm
      v-if="!disabled"
      :open="isEditingSubject"
      @cancel="isEditingSubject = false"
      @submit="handleUpdateSubject"
    >
      <template v-slot:header> {{ t('edit_name', { name: patch.name }) }} </template>
      <FlotoFormItem
        id="subject-input"
        v-model="editValueModel.title"
        :label="t('title')"
        :placeholder="t('title')"
        rules="required|short_text"
      />
      <FlotoFormItem id="description-input" :label="t('description')">
        <FlotoRichEditor
          v-model="editValueModel.description"
          :placeholder="t('description')"
          :affix-toolbar="false"
        />
      </FlotoFormItem>
      <FlotoFormItem
        id="kbId-input"
        v-model="editValueModel.kbId"
        :label="tc('kb_number')"
        :placeholder="tc('kb_number')"
      />
      <FlotoFormItem
        id="releaseDate-input"
        v-model="editValueModel.releaseDate"
        :label="tc('release_date')"
        rules="required|nonzero"
        :placeholder="tc('release_date')"
      >
        <FlotoDatePicker
          v-model="editValueModel.releaseDate"
          :max-date="Moment().valueOf()"
          show-time
        />
      </FlotoFormItem>
      <FlotoFormItem
        id="supportUrl-input"
        v-model="editValueModel.supportUrl"
        :label="t('reference_url')"
        rules="ip_or_host"
      />
      <template v-slot:actions="{ submit, hide }">
        <MButton id="update-btn" :loading="updatingSubject" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, onActivated, defineAsyncComponent } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@state/modulesStore'
import { useLicenseComputed } from '@state/license/helpers'
import { useOpenPanels } from '@/composables/useOpenPanels'
import Pick from 'lodash/pick'
import Moment from 'moment'
import Constants from '@constants'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const AuditContainer = defineAsyncComponent(() => import('@/components/audit/audit-container.vue'))
import {
  getApi,
  updateApi,
  manualpatchDeleteApi,
  bulkApprovePatchApi,
  bulkDeclinePatchApi,
} from '../patch-api'
import ActionMenu from './action-menu.vue'
import PatchDetailV2 from './detail/detail-v2.vue'
import OverviewTab from './overview-tab.vue'
const EndpointTab = defineAsyncComponent(() => import('./endpoint-tab.vue'))
const SupersededTab = defineAsyncComponent(() => import('./superseded-tab.vue'))
const InstallationTab = defineAsyncComponent(() => import('./patch-installation-tab.vue'))
// import AffectedProductsTab from './patch-affected-products-tab.vue'
// import DownloadUrlTab from './download-url-tab.vue'
const VulnerabilityTab = defineAsyncComponent(() => import('./vulnerability-tab.vue'))
import PatchApproveBtn from './action-menu-items/patch-approve-btn.vue'
import PatchDeclineBtn from './action-menu-items/patch-decline-btn.vue'
import ConfirmPublishPatchModal from './confirm-publish-patch-modal.vue'
import { usePanelTabInfo, approvalPendingNote } from '@/composables/usePanelTabInfo'
import {
  patchCategoryOptions,
  patchSeverityOptions,
  patchSeverityColor,
  patchApprovalStatusOptions,
  patchApprovalStatusColor,
} from '../helpers/options-map'

defineOptions({
  name: 'PatchDetail',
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
  sourceView: { type: String, default: 'patch' },
  // false when rendered inside the shared list+detail split panel (see
  // panel-modules-registry.js / DetailPane) — that shell already provides its
  // own tab strip with a close action, so the page-level back button and
  // FlotoFixedView chrome would be redundant/conflicting there.
  isPage: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['delete'])

// Composables
const { t, __t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()
const { availableModules } = useLicenseComputed()
const { setPanelName } = useOpenPanels()

// The Vulnerabilities tab surfaces CVE data owned by the Vulnerability module, so
// it only applies when that module is licensed.
const hasVulnLicense = computed(() => (availableModules.value || []).indexOf(Constants.VULN) >= 0)

// State
const patch = ref({})

// Labels this record's split-view tab and fills its hover card with the same
// severity / approval / category the meta bar shows. Without it the panel opens
// before any fetch resolves and the tab keeps its loading shimmer forever.
const CATEGORY_LABEL = Object.fromEntries(patchCategoryOptions().map((o) => [o.key, o.text]))
const SEVERITY_LABEL = Object.fromEntries(patchSeverityOptions().map((o) => [o.key, o.text]))
const APPROVAL_LABEL = Object.fromEntries(patchApprovalStatusOptions().map((o) => [o.key, o.text]))
const SEVERITY_COLOR = patchSeverityColor()
const APPROVAL_COLOR = patchApprovalStatusColor()
function mapPanelTabInfo(r) {
  return {
    meta: {
      entries: [
        r.severity && {
          key: 'severity',
          prefix: t('severity'),
          label: SEVERITY_LABEL[r.severity] || r.severity,
          color: SEVERITY_COLOR[r.severity],
        },
        r.approvalStatus && {
          key: 'approval',
          prefix: tc('approval'),
          label: APPROVAL_LABEL[r.approvalStatus] || r.approvalStatus,
          color: APPROVAL_COLOR[r.approvalStatus],
        },
        r.category && {
          key: 'category',
          prefix: tc('category'),
          label: CATEGORY_LABEL[r.category] || r.category,
        },
      ].filter(Boolean),
      note: approvalPendingNote(r.approvalStatus, t),
    },
  }
}

usePanelTabInfo(() => props.moduleName, patch, mapPanelTabInfo)
const activeTabKey = ref('overview')
/** Bump to force the active tab body to remount and refetch. */
const tabRenderKey = ref(0)
const error = ref(null)
const loading = ref(true)
const allowedTabs = ref([])
const showConfirmPublishPatchModal = ref(false)
const isEditingSubject = ref(false)
const updatingSubject = ref(false)
const editValueModel = ref({})

// Computed
const defaultBackLink = computed(() => {
  if (props.sourceView === 'vulnerability') {
    return modulesStore.getModuleRoute('vulnerability-patch-view', '')
  }
  return modulesStore.getModuleRoute('patch', '')
})

const allowActionMenu = computed(() => {
  return (
    (patch.value.approvalStatus === 'approved' && patch.value.source !== 'manual') ||
    (patch.value.source === 'manual' &&
      patch.value.approvalStatus === 'approved' &&
      patch.value.status === 'published') ||
    (patch.value.downloadStatus !== 'success' && patch.value.source !== 'manual')
  )
})

const showPublishBtn = computed(() => patch.value.status === 'draft')

const showApproveBtn = computed(
  () =>
    patch.value.category !== 'definition_updates' &&
    (patch.value.approvalStatus === 'not_approved' || patch.value.approvalStatus === 'declined')
)

const showDeclineBtn = computed(
  () =>
    patch.value.category !== 'definition_updates' &&
    (patch.value.approvalStatus === 'not_approved' || patch.value.approvalStatus === 'approved')
)

const tabComponent = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).component
})

const tabComponentProps = computed(() => {
  return (allowedTabs.value.find((t) => t.id === activeTabKey.value) || {}).componentProps || {}
})

// Methods
// Tab order/labels mirror the prototype (Overview, Vulnerabilities, Endpoint,
// Deployment, Superseded, Audit Trail). Affected Products and File Details
// aren't in the prototype's tab bar but are kept so no existing
// functionality is lost.
const setTabs = () => {
  const restTabs = [
    ...(hasVulnLicense.value && patch.value.platform === 'windows'
      ? [
          {
            id: 'vulnerabilities',
            name: tc('vulnerability', 2),
            component: VulnerabilityTab,
          },
        ]
      : []),
    {
      id: 'endpoint',
      name: tc('endpoint'),
      component: EndpointTab,
    },
    {
      // Prototype renames Installation -> Deployment; underlying tab keeps its
      // existing CRUD table (InstallationTab) unchanged.
      id: 'installation',
      name: t('deployment'),
      component: InstallationTab,
    },
    ...(patch.value.platform === 'windows'
      ? [
          {
            id: 'superseded',
            name: tc('superseded'),
            component: SupersededTab,
          },
        ]
      : []),
    {
      id: 'activity',
      name: tc('audit_trail'),
      component: AuditContainer,
    },
    // {
    //   id: 'affectedProducts',
    //   name: tc('affected_products'),
    //   component: AffectedProductsTab,
    // },
    // {
    //   id: 'download_url',
    //   name: `${t('file_details')}`,
    //   component: DownloadUrlTab,
    // },
  ]
  const tabs = [
    {
      id: 'overview',
      name: t('overview'),
      component: OverviewTab,
      componentProps: { visibleTabIds: restTabs.map((tab) => tab.id) },
    },
    ...restTabs,
  ]
  allowedTabs.value = Object.freeze(tabs)
}

const getPatch = () => {
  loading.value = true
  patch.value = {}
  return getApi(props.resourceId)
    .then((patchData) => {
      loading.value = false
      patch.value = patchData
      setTabs()
      return patchData
    })
    .catch((e) => {
      error.value = e
      loading.value = false
      router.replace(modulesStore.getModuleRoute('patch', ''))
    })
}

const handleApproveFn = () => {
  return bulkApprovePatchApi([patch.value.id])
}

const handlePublishPatch = () => {
  update({ status: 'published' })
}

const handleConfirmPublish = () => {
  showConfirmPublishPatchModal.value = false
  update({ status: 'published' }, true)
}

const handleDeclineFn = () => {
  return bulkDeclinePatchApi([patch.value.id])
}

const handleEditSubject = () => {
  editValueModel.value = Pick(patch.value, [
    'title',
    'description',
    'kbId',
    'releaseDate',
    'supportUrl',
  ])
  isEditingSubject.value = true
}

const handleUpdateSubject = () => {
  updatingSubject.value = true
  update(editValueModel.value)
    .then(() => {
      editValueModel.value = {}
      isEditingSubject.value = false
    })
    .finally(() => {
      updatingSubject.value = false
    })
}

const refreshPatch = (reRenderTabs = undefined, showLoader = false) => {
  if (showLoader) loading.value = true
  return getApi(props.resourceId)
    .then((patchData) => {
      patch.value = patchData
      if (reRenderTabs && reRenderTabs.indexOf(activeTabKey.value) >= 0) {
        tabRenderKey.value = tabRenderKey.value + 1
      }
      setTabs()
      return patchData
    })
    .finally(() => {
      if (showLoader) loading.value = false
    })
}

const update = (change, forceUpdate = false) => {
  if (Object.keys(change).length) {
    if (forceUpdate !== true && 'status' in change && change.status === 'published') {
      showConfirmPublishPatchModal.value = true
      return Promise.resolve()
    }
    return updateApi({
      id: patch.value.id,
      type: patch.value.type,
      ...change,
    }).then((data) => {
      patch.value = { ...patch.value, ...data }
      if (props.onChange) {
        props.onChange(data)
      }
      return data
    })
  }
  return refreshPatch()
}

const handleArchive = () => {
  manualpatchDeleteApi(patch.value.id).then(() => emit('delete'))
}

// Watchers
watch(() => props.resourceId, getPatch, { immediate: true })

// The split-view panel wraps each open tab's DetailPane in <KeepAlive>, keyed
// by moduleName+id — closing a panel tab drops its entry from openPanels, but
// KeepAlive still reactivates the SAME cached PatchDetail instance if that
// patch is reopened (no remount, so getPatch()'s immediate watcher above
// never re-fires). The reopened tab's fresh openPanels entry starts with
// name: null, and usePanelTabInfo's watcher won't refire on unchanged data.
// Re-push id AND title on every activation — passing only the id would wipe
// the title and leave the tab showing just the id.
onActivated(() => {
  if (patch.value?.name) {
    setPanelName(patch.value.id, props.moduleName, patch.value.name, patch.value.title || null)
  }
})
</script>
