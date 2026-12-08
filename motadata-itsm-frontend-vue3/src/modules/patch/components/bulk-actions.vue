<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:delete="{ hide }">
      <Archive
        :module-name="moduleName"
        :handle-archive-items="handleBulkArchive"
        @trigger="hide"
      />
    </template>

    <template v-slot:download="{ hide }">
      <Download
        :resource-ids="selectedItemIds"
        :module-name="moduleName"
        @done="refreshList"
        @trigger="hide"
      />
    </template>

    <template v-slot:approve="{ hide }" v-if="!hideActions.includes('approve')">
      <ApproveBtn :handle-approve-fn="handleApproveFn" @trigger="hide" @refresh="refreshList">
        <template v-slot:trigger>
          <MIcon name="check" class="action-menu-icon" />
          <span class="ml-1 action-menu-text">
            {{ tc('approve') }}
          </span>
        </template>
      </ApproveBtn>
    </template>

    <template v-slot:decline="{ hide }" v-if="!hideActions.includes('decline')">
      <DeclineBtn :handle-decline-fn="handleDeclineFn" @trigger="hide" @refresh="refreshList">
        <template v-slot:trigger>
          <MIcon name="times" class="action-menu-icon" />
          <span class="ml-2 action-menu-text">
            {{ computerId ? tc('ignore') : tc('decline') }}
          </span>
        </template>
      </DeclineBtn>
    </template>

    <template v-slot:installPatch="{ hide }">
      <DeployAction
        :patch-ids="selectedItemIds"
        :endpoint-ids="endpointIds"
        :title="installPatchTitle"
        v-bind="$attrs"
        @trigger="hide"
      />
    </template>

    <template v-slot:uninstallPatch="{ hide }">
      <DeployAction
        :title="uninstallPatchTitle"
        action="uninstall"
        :patch-ids="selectedItemIds"
        :endpoint-ids="endpointIds"
        v-bind="$attrs"
        @trigger="hide"
      />
    </template>

    <template v-slot:remediation="{ hide }">
      <FlotoAnchorLink :aria-label="t('remediation')" @click="triggerRemediation(hide)">
        <MIcon name="patch-deployment" class="action-menu-icon" />
        <span class="ml-1 action-menu-text">
          {{ t('remediation') }}
        </span>
      </FlotoAnchorLink>
      <FlotoConfirmModal
        :open="showRemediationModal"
        prevent-auto-close-on-confirm
        @cancel="showRemediationModal = false"
        @confirm="handleConfirmRemediation"
      >
        <template v-slot:icon>
          <MIcon name="patch-deployment" class="w-full text-primary" size="2x" />
        </template>
        <template v-slot:message>
          {{ t('confirm_remediation_action') }}
        </template>
      </FlotoConfirmModal>
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@state/modulesStore'
import Constants from '@constants'
import { bulkApprovePatchApi, bulkDeclinePatchApi } from '../patch-api'
import Download from './action-menu-items/download.vue'
import ApproveBtn from './action-menu-items/patch-approve-btn.vue'
import DeclineBtn from './action-menu-items/patch-decline-btn.vue'
import Archive from './action-menu-items/archive.vue'
import DeployAction from './action-menu-items/deploy-action.vue'
import BulkActionMenu from '@components/bulk-action-menu.vue'

defineOptions({ name: 'BulkActions' })

// Props
const props = defineProps({
  hideActions: {
    type: Array,
    default: () => [],
  },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  // Full row details for the current selection. The 'patch-view' remediation
  // flow partitions on this to route only the approved patches to deployment.
  selectedItems: { type: Array, default: () => [] },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  moduleName: { type: String, required: true },
  computerId: { type: Number, default: undefined },
  bulkArchiveFn: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['bulk-update-error'])

// Composables
const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

const showRemediationModal = ref(false)

// Computed
const actions = computed(() => {
  let baseActions = ['download', 'approve', 'decline']

  if (props.mode === 'missing') {
    baseActions = ['installPatch', ...(props.computerId ? ['decline'] : [])]
  }
  if (props.mode === 'installed') {
    baseActions = ['uninstallPatch']
  }
  if (props.mode === 'deployment') {
    baseActions = ['delete']
  }
  // Vulnerability-Patch-View: approve/decline (patch APIs) plus remediation,
  // which routes approved patches into remote deployment. No download here.
  if (props.mode === 'patch-view') {
    baseActions = ['approve', 'decline', 'remediation']
  }
  if (props.mode === 'ignored') {
    baseActions = baseActions.filter((a) => a !== 'decline')
  }

  return props.hideActions.length
    ? baseActions.filter((a) => props.hideActions.indexOf(a) === -1)
    : baseActions
})

const installPatchTitle = computed(() => `${t('install_patch')}`)
const uninstallPatchTitle = computed(() => `${t('uninstall_patch')}`)
const endpointIds = computed(() => (props.computerId ? [props.computerId] : undefined))

// Methods
const handleBulkArchive = () => {
  if (props.bulkArchiveFn) {
    return props.bulkArchiveFn(props.selectedItemIds)
  }
}

const handleApproveFn = () => {
  return bulkApprovePatchApi(props.selectedItemIds)
}

const handleDeclineFn = () => {
  return bulkDeclinePatchApi(props.selectedItemIds, props.computerId)
}

// Patch-view rows expose `patchApprovalStatus`; the Detected CVEs flow uses
// `approvalStatus`. Treat either 'approved' value as approved.
const isItemApproved = (item) =>
  !!item &&
  (item.patchApprovalStatus === Constants.APPROVED || item.approvalStatus === Constants.APPROVED)

// Only approved patches can be remediated — deploying an unapproved patch is
// invalid, so route just the approved ids.
const approvedPatchIds = () => props.selectedItems.filter(isItemApproved).map((item) => item.id)

const triggerRemediation = (hide) => {
  hide()
  setTimeout(() => {
    showRemediationModal.value = true
  }, 400)
}

const handleConfirmRemediation = () => {
  showRemediationModal.value = false
  const stateData = {
    patchIds: JSON.parse(JSON.stringify(approvedPatchIds())),
    action: 'install',
  }
  const routeLocation = modulesStore.getModuleRoute('remote-deployment', 'create', {
    params: { configType: Constants.PATCH_REMOTE_DEPLOYMENT },
    state: stateData,
  })
  return router.push(routeLocation)
}
</script>
