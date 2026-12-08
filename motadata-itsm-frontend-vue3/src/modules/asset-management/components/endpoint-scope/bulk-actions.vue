<template>
  <BulkActionMenu :actions="actions">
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
import { deleteComputerApi } from '@/modules/patch-management/patch-management-api'
import { updateAdminCredentialApi } from '@/modules/computer/computer-api'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import ConfigureCredential from '@/modules/computer/components/action-menu-items/configure-credential.vue'
import Delete from './delete.vue'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, default: () => [] },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  showNote: { type: Boolean, default: false },
})

const emit = defineEmits(['bulk-action-error', 'bulk-delete-success'])

const { t } = useI18n()

const configureCredentialRef = ref(null)

// Credential is scoped to macOS-only: the Configure Administrator Credential
// action is only meaningful for endpoints OS Patch Deployment reads it on,
// so it stays hidden unless the selection contains at least one macOS
// endpoint (CRED_001 §2), and the save only ever targets those mac ids.
const macEndpointIds = computed(() =>
  (props.selectedItemFullDetails || [])
    .filter((item) => String((item || {}).platform || '').toLowerCase() === 'mac')
    .map((item) => item.id)
)

const nonMacCount = computed(
  () =>
    (props.selectedItemFullDetails || []).filter(
      (item) => String((item || {}).platform || '').toLowerCase() !== 'mac'
    ).length
)

const actions = computed(() =>
  macEndpointIds.value.length ? ['credential', 'delete'] : ['delete']
)

function unselectAll() {
  props.toggleSelectAll()
}

function bulkDelete() {
  return deleteComputerApi(props.selectedItemIds).then(() => {
    props.refreshList()
    emit('bulk-delete-success')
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

function updateCredential(change) {
  return updateAdminCredentialApi(macEndpointIds.value, change).then((response) => {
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
