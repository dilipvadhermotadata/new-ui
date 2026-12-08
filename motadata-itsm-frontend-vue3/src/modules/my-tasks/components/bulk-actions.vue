<template>
  <BulkActionMenu :actions="actions">
    <!-- Update Template -->
    <template #update="{ hide }">
      <FlotoAnchorLink :aria-label="t('update')" @click="handleUpdateTrigger(hide)">
        <MIcon name="sync" class="action-menu-icon" />
        <span class="mx-1 action-menu-text">{{ t('update') }}</span>
      </FlotoAnchorLink>
    </template>

    <!-- Archive Template -->
    <template #archive="{ hide }">
      <Archive :module-name="moduleName" :handle-archive-items="archiveItems" @trigger="hide" />
    </template>

    <!-- Close Template -->
    <template #close="{ hide }">
      <Close :module-name="moduleName" :handle-close-items="closeItems" @trigger="hide" />
    </template>

    <!-- Restore Template (for archived view) -->
    <template #restore="{ hide }">
      <Restore :module-name="moduleName" :handle-restore-items="restoreItems" @trigger="hide" />
    </template>

    <!-- Delete Template (for archived view) -->
    <template #delete="{ hide }">
      <Delete :module-name="moduleName" :handle-delete-items="deleteItems" @trigger="hide" />
    </template>
  </BulkActionMenu>

  <!-- Update Drawer Component -->
  <Update
    ref="updateRef"
    :module-name="moduleName"
    :selected-ids="selectedItemIds"
    @trigger="() => {}"
    @done="handleActionDone"
    @bulk-update-error="handleBulkUpdateError"
  />
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status/helpers'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import Archive from './action-menu-items/archive.vue'
import Close from './action-menu-items/close.vue'
import Restore from './action-menu-items/restore.vue'
import Delete from './action-menu-items/delete.vue'
import Update from './action-menu-items/update.vue'
import {
  bulkArchiveTasksApi,
  bulkRestoreTasksApi,
  bulkPermanentDeleteTasksApi,
  bulkUpdateTasksApi,
} from '../my-tasks-api'
import Constants from '@/constants'

defineOptions({
  name: 'TaskBulkActions',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  currentPageSelectedItemIds: { type: Array, default: () => [] },
  toggleSelectAll: { type: Function, default: () => {} },
  refreshList: { type: Function, default: () => {} },
})

// Emits
const emit = defineEmits(['bulk-update-error'])

// Composables
const { t } = useI18n()
const { taskStatus } = useStatusComputed()

// Data
const updateRef = ref(null)

// Computed
const actions = computed(() => {
  if (props.mode === 'archive') {
    return ['restore', 'delete']
  }

  return ['update', 'archive', 'close']
})

const closedStatusId = computed(() => {
  const closedStatus = (taskStatus.value || []).find(
    (s) => (s.systemName || '').toLowerCase() === 'closed'
  )
  return closedStatus?.key || closedStatus?.id
})

// Methods
const handleActionDone = () => {
  props.refreshList()
}

const unselectAll = () => {
  if (props.toggleSelectAll) {
    props.toggleSelectAll()
  }
}

const handleUpdateTrigger = (hide) => {
  hide()
  if (updateRef.value) {
    updateRef.value.open()
  }
}

// Handler functions passed to action menu items
const archiveItems = () => {
  return bulkArchiveTasksApi(props.selectedItemIds).then((result) => {
    handleBulkUpdateError(result?.failed || [])
    props.refreshList()
  })
}

const closeItems = () => {
  if (!closedStatusId.value) {
    throw new Error(t('closed_status_not_found'))
  }

  return bulkUpdateTasksApi(props.selectedItemIds, { statusId: closedStatusId.value }).then(
    (result) => {
      handleBulkUpdateError(result?.failed || [])
      props.refreshList()
    }
  )
}

const restoreItems = () => {
  return bulkRestoreTasksApi(props.selectedItemIds).then((result) => {
    handleBulkUpdateError(result?.failed || [])
    props.refreshList()
  })
}

const deleteItems = () => {
  return bulkPermanentDeleteTasksApi(props.selectedItemIds).then((result) => {
    handleBulkUpdateError(result?.failed || [])
    props.refreshList()
  })
}

// Always called, even with an empty list, so a fully successful run clears any stale error banner.
const handleBulkUpdateError = (failed) => {
  // Map failed items to include task name/subject from selectedItemFullDetails
  const items = failed
    .map((f) => {
      const task = props.selectedItemFullDetails.find((x) => x.id === f.id)
      if (task) {
        return {
          ...f,
          subject: task.subject,
          name: task.name || task.subject,
        }
      }
      return undefined
    })
    .filter(Boolean)

  emit('bulk-update-error', items)
}
</script>
