<template>
  <BulkActionMenu :actions="actions">
    <template #scan="{ hide }">
      <BulkScan
        :selected-item-ids="selectedItemIds"
        :bulk-scan="handleBulkScan"
        resource="endpoints"
        @trigger="hide"
      />
    </template>
    <template #reboot="{ hide }">
      <BulkReboot
        :selected-item-ids="selectedItemIds"
        :bulk-reboot="handleBulkReboot"
        resource="endpoints"
        @trigger="hide"
      />
    </template>
    <template #addTags="{ hide }">
      <BulkAddTags
        :selected-item-ids="selectedItemIds"
        :bulk-add-tags="handleBulkAddTags"
        @trigger="hide"
      >
        <template #trigger>
          <FlotoAnchorLink :aria-label="t('add_tag')">
            <MIcon name="tags" class="action-menu-icon" />
            <span class="ml-1 action-menu-text">{{ t('add_tag') }}</span>
          </FlotoAnchorLink>
        </template>
      </BulkAddTags>
    </template>
    <template #credential="{ hide }">
      <FlotoAnchorLink :aria-label="t('credential')" @click="handleCredentialTrigger(hide)">
        <MIcon name="key" class="action-menu-icon" />
        <span class="ml-1 action-menu-text">{{ t('credential') }}</span>
      </FlotoAnchorLink>
    </template>
    <template #delete="{ hide }">
      <Delete :bulk-delete-items="bulkDelete" :show-note="showNote" @trigger="hide" />
    </template>
  </BulkActionMenu>
  <ConfigureCredential
    ref="configureCredentialRef"
    :update-api="updateCredential"
    :non-mac-count="nonMacCount"
    @done="handleCredentialDone"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { deleteComputerApi } from '../patch-management-api'
import {
  bulkScanEndpointsApi,
  bulkRebootEndpointsApi,
  bulkAddTagsEndpointsApi,
  updateAdminCredentialApi,
} from '@modules/computer/computer-api'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import BulkScan from '@modules/asset-management/components/endpoint-scope/bulk-scan.vue'
import BulkReboot from '@modules/asset-management/components/endpoint-scope/bulk-reboot.vue'
import BulkAddTags from '@modules/computer/components/action-menu-items/bulk-add-tags.vue'
import ConfigureCredential from '@modules/computer/components/action-menu-items/configure-credential.vue'
import Delete from './delete.vue'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, default: () => [] },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  showNote: { type: Boolean, default: false },
  allowScanReboot: { type: Boolean, default: false },
})

const emit = defineEmits(['bulk-action-error'])

const { t } = useI18n()

const configureCredentialRef = ref(null)

// Backend accepts adminUserName/adminPassword for any platform, but OS Patch
// Deployment only ever reads it on macOS — non-mac endpoints in the selection
// would silently receive an inert credential, so warn instead of relying on
// a backend failure that never comes.
const nonMacCount = computed(
  () =>
    (props.selectedItemFullDetails || []).filter(
      (item) => String((item || {}).platform || '').toLowerCase() !== 'mac'
    ).length
)

const actions = computed(() => {
  const a = []
  if (props.allowScanReboot) a.push('scan', 'reboot', 'addTags')
  a.push('credential', 'delete')
  return a
})

function bulkDelete() {
  return deleteComputerApi(props.selectedItemIds).then(() => {
    props.refreshList()
  })
}

function enrichFailures(failed) {
  return (failed || []).map((f) => {
    const i = (props.selectedItemFullDetails || []).find((x) => x.id === f.id)
    return {
      id: f.id,
      message: f.message,
      name: i ? i.name : `#${f.id}`,
      subject: i ? i.hostName || i.name : '',
    }
  })
}

function handleBulkScan() {
  return bulkScanEndpointsApi(props.selectedItemIds).then((response) => {
    const failures = enrichFailures(response && response.failed)
    if (failures.length) emit('bulk-action-error', failures)
    props.refreshList()
  })
}

function handleBulkReboot() {
  return bulkRebootEndpointsApi(props.selectedItemIds).then((response) => {
    const failures = enrichFailures(response && response.failed)
    if (failures.length) emit('bulk-action-error', failures)
    props.refreshList()
  })
}

function handleBulkAddTags(tags) {
  return bulkAddTagsEndpointsApi(props.selectedItemIds, tags).then((response) => {
    const failures = enrichFailures(response && response.failed)
    if (failures.length) emit('bulk-action-error', failures)
    props.refreshList()
  })
}

function updateCredential(change) {
  return updateAdminCredentialApi(props.selectedItemIds, change).then((response) => {
    const failures = enrichFailures(response && response.failed)
    if (failures.length) emit('bulk-action-error', failures)
    return response
  })
}

function handleCredentialDone() {
  props.refreshList()
}

function handleCredentialTrigger(hide) {
  hide()
  setTimeout(() => {
    configureCredentialRef.value?.open?.()
  }, 400)
}
</script>
