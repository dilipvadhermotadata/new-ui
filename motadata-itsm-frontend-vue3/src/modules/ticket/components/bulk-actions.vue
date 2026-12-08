<template>
  <BulkActionMenu :actions="actions">
    <template #update="{ hide }">
      <FlotoAnchorLink :aria-label="t('update')" @click="handleUpdateTrigger(hide)">
        <MIcon name="sync" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('update') }} </span>
      </FlotoAnchorLink>
    </template>
    <template #add_solution="{ hide }">
      <FlotoAnchorLink :aria-label="t('add_solution')" @click="handleAddSolutionTrigger(hide)">
        <MIcon name="puzzle-piece" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('add_solution') }} </span>
      </FlotoAnchorLink>
    </template>
    <template #add_diagnosis="{ hide }">
      <FlotoAnchorLink :aria-label="t('diagnosis')" @click="handleAddDiagnosisTrigger(hide)">
        <MIcon name="diagnosis" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('diagnosis') }} </span>
      </FlotoAnchorLink>
    </template>
    <template #merge="{ hide }">
      <FlotoAnchorLink :aria-label="t('merge')" @click="handleMergeTrigger(hide)">
        <MIcon name="merge" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('merge') }} </span>
      </FlotoAnchorLink>
    </template>
    <template #mark_as_spam="{ hide }">
      <MarkAsSpam
        :module-name="moduleName"
        :handle-spam-requests="handleMarkAsSpam"
        @trigger="hide"
      />
    </template>
    <template #restore="{ hide }">
      <Restore :module-name="moduleName" :handle-restore-items="restoreItems" @trigger="hide" />
    </template>
    <template #delete="{ hide }">
      <Delete :module-name="moduleName" :handle-delete-items="deleteItems" @trigger="hide" />
    </template>
    <template #unmark_as_spam="{ hide }">
      <UnmarkAsSpam
        :module-name="moduleName"
        :handle-un-spam-requests="markAsUnspam"
        @trigger="hide"
      />
    </template>
    <template #claim="{ hide }">
      <FlotoAnchorLink :aria-label="t('claim')" @click="handleClaimTrigger(hide)">
        <MIcon name="user" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('claim') }} </span>
      </FlotoAnchorLink>
    </template>
    <template #assign>
      <FlotoTechnicianPicker
        show-load-indicator
        :module-name="moduleName"
        :overlay-style="{ zIndex: 1050 }"
        @selected="handleAssignSelected"
      >
        <template #trigger="{ toggle }">
          <FlotoAnchorLink :aria-label="t('assign')" @click="toggle">
            <MIcon name="user-plus" class="action-menu-icon" />
            <span class="mx-1 action-menu-text"> {{ t('assign') }} </span>
          </FlotoAnchorLink>
        </template>
      </FlotoTechnicianPicker>
    </template>
    <template #archive="{ hide }">
      <Archive :module-name="moduleName" :handle-archive-requests="bulkDelete" @trigger="hide" />
    </template>
    <template #close="{ hide }">
      <FlotoAnchorLink :aria-label="t('close')" @click="handleCloseTrigger(hide)">
        <MIcon name="times-circle" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('close') }} </span>
      </FlotoAnchorLink>
    </template>
    <template #resolve="{ hide }">
      <FlotoAnchorLink :aria-label="t('resolve')" @click="handleResolveTrigger(hide)">
        <MIcon name="check-circle" class="action-menu-icon" />
        <span class="mx-1 action-menu-text"> {{ t('resolve') }} </span>
      </FlotoAnchorLink>
    </template>
  </BulkActionMenu>
  <!-- drawers components -->
  <Update
    ref="updateRef"
    :module-name="moduleName"
    :selected-ids="selectedItemIds"
    @trigger="hide"
    @done="handleActionDone"
    @bulk-update-error="handleFailedResponse"
  />
  <Merge
    ref="mergeRef"
    :module-name="moduleName"
    :selected-item-ids="selectedItemIds"
    :defautl-primary="defautlPrimary"
    @trigger="hide"
    @done="handleActionDone"
    @bulk-update-error="handleFailedResponse"
  />
  <AddSolution
    ref="addSolutionRef"
    :module-name="moduleName"
    :selected-ids="selectedItemIds"
    @trigger="hide"
    @done="handleActionDone"
    @bulk-update-error="handleFailedResponse"
  />
  <AddDiagnosis
    ref="addDiagnosisRef"
    :module-name="moduleName"
    :selected-ids="selectedItemIds"
    @trigger="hide"
    @done="handleActionDone"
    @bulk-update-error="handleFailedResponse"
  />
  <Claim
    ref="claimRef"
    :module-name="moduleName"
    :selected-item-ids="selectedItemIds"
    :handle-claim-requests="handleClaimRequests"
    @trigger="hide"
    @done="handleActionDone"
  />
  <Close
    ref="closeRef"
    :module-name="moduleName"
    :selected-item-ids="selectedItemIds"
    :handle-close-requests="handleCloseRequests"
    @trigger="hide"
    @done="handleActionDone"
  />
  <Resolve
    ref="resolveRef"
    :module-name="moduleName"
    :handle-resolve-requests="handleResolveRequests"
    @trigger="hide"
    @done="handleActionDone"
  />
  <Assign
    ref="assignRef"
    :module-name="moduleName"
    :selected-item-ids="selectedItemIds"
    :handle-assign-requests="handleAssignRequests"
    @trigger="hide"
    @done="handleActionDone"
  />
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '@/state/auth/authStore'
import { useStatusComputed } from '@/state/status/helpers'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import Update from './action-menu-items/update.vue'
import AddSolution from './action-menu-items/add-solution.vue'
import AddDiagnosis from './action-menu-items/add-diagnosis.vue'
import MarkAsSpam from './action-menu-items/mark-as-spam.vue'
import UnmarkAsSpam from './action-menu-items/unmark-as-spam.vue'
import Archive from './action-menu-items/archive.vue'
import Restore from './action-menu-items/restore.vue'
import Delete from './action-menu-items/delete.vue'
import Claim from './action-menu-items/claim.vue'
import Assign from './action-menu-items/assign.vue'
import Close from './action-menu-items/close.vue'
import Resolve from './action-menu-items/resolve.vue'
import Merge from './action-menu-items/merge/merge.vue'
import {
  bulkUpdateApi,
  bulkDeleteApi,
  bulkUnMarkAsSpamApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
} from '../ticket-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'BulkActions',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  items: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  defautlPrimary: { type: Object, default: undefined },
})

const { t } = useI18n()
// Emits
const emit = defineEmits(['bulk-update-error'])

// Stores
const authStore = useAuthStore()
const status = useStatusComputed()

// Data
const rendorCount = ref(1)
const updateRef = ref(null)
const mergeRef = ref(null)
const addSolutionRef = ref(null)
const addDiagnosisRef = ref(null)
const claimRef = ref(null)
const closeRef = ref(null)
const resolveRef = ref(null)
const assignRef = ref(null)
// Computed
const user = computed(() => authStore.user)

// Actions configuration - exactly matching Vue 2 logic
const actions = computed(() => {
  let actions = [
    'update',
    'merge',
    'claim',
    'assign',
    'resolve',
    'close',
    'mark_as_spam',
    'archive',
  ]

  if (props.mode === 'spam') {
    actions = ['unmark_as_spam', 'archive']
  }
  if (props.mode === 'archive') {
    actions = ['restore', 'delete']
  }
  if (props.moduleName !== 'request') {
    actions = actions.filter((a) => ['mark_as_spam'].indexOf(a) === -1)
  }
  if (props.moduleName !== 'request') {
    actions = actions.filter((c) => c !== 'merge')
  }
  if (props.moduleName === 'change' || props.moduleName === 'release') {
    actions = actions.filter((c) => c !== 'close' && c !== 'resolve')
  }
  if (props.moduleName === 'problem') {
    actions = actions.filter((c) => c !== 'resolve')
  }
  if (
    (props.moduleName === 'request' || props.moduleName === 'problem') &&
    ['spam', 'archive'].indexOf(props.mode) === -1
  ) {
    actions = actions.concat(['add_solution'])
  }
  if (props.moduleName === 'request' && ['spam', 'archive'].indexOf(props.mode) === -1) {
    actions = actions.concat(['add_diagnosis'])
  }

  return actions
})

// Watchers
watch(
  () => props.selectedItemIds,
  (newValue) => {
    rendorCount.value = rendorCount.value + 1
  }
)

// Methods
const unselectAll = () => {
  props.toggleSelectAll()
}

const handleActionDone = () => {
  props.refreshList()
}

// Public method to open Update drawer programmatically (called by menu item via parent)
const openUpdateDrawer = () => {
  updateRef.value?.open?.()
}
const openMergeDrawer = () => {
  mergeRef.value?.open?.()
}
const openAddSolutionDrawer = () => {
  addSolutionRef.value?.open?.()
}
const openAddDiagnosisDrawer = () => {
  addDiagnosisRef.value?.open?.()
}
const openClaimDrawer = () => {
  claimRef.value?.open?.()
}
const openCloseDrawer = () => {
  closeRef.value?.open?.()
}
const openResolveDrawer = () => {
  resolveRef.value?.open?.()
}
const handleAssignSelected = (user) => {
  assignRef.value?.triggerAction?.(user)
}
const handleMergeTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openMergeDrawer()
  }, 400)
}
const handleUpdateTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openUpdateDrawer()
  }, 400)
}
const handleAddSolutionTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openAddSolutionDrawer()
  }, 400)
}
const handleAddDiagnosisTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openAddDiagnosisDrawer()
  }, 400)
}
const handleClaimTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openClaimDrawer()
  }, 400)
}
const handleCloseTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openCloseDrawer()
  }, 400)
}
const handleResolveTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    openResolveDrawer()
  }, 400)
}
const handleClaimRequests = (noteData = {}) => {
  const updateData = {
    technicianId: user.value.id,
    ...noteData, // Include note data (notes, noteAttachments, etc.)
  }
  return bulkUpdate(updateData)
}

const handleAssignRequests = (userId, noteData = {}) => {
  const updateData = {
    technicianId: userId,
    ...noteData, // Include note data (notes, noteAttachments, etc.)
  }
  return bulkUpdate(updateData)
}

const handleCloseRequests = (noteData = {}) => {
  const findStatus = status[`${props.moduleName}FindStatus`]
  if (findStatus && findStatus.value) {
    const closedStatus = findStatus.value('closed')
    if (closedStatus) {
      const updateData = {
        statusId: closedStatus.id,
        ...noteData, // Include note data (notes, noteAttachments, etc.)
      }
      return bulkUpdate(updateData)
    }
  }
  return Promise.resolve()
}

const handleResolveRequests = (noteData = {}) => {
  const findStatus = status[`${props.moduleName}FindStatus`]
  if (findStatus && findStatus.value) {
    const resolvedStatus = findStatus.value('resolved')
    if (resolvedStatus) {
      const updateData = {
        statusId: resolvedStatus.id,
        ...noteData, // Include note data (notes, noteAttachments, etc.)
      }
      return bulkUpdate(updateData)
    }
  }
  return Promise.resolve()
}

const handleMarkAsSpam = () => {
  return bulkUpdate({ spam: true }).then(() => props.refreshList())
}

const markAsUnspam = () => {
  return bulkUnMarkAsSpamApi(props.selectedItemIds).then(() => props.refreshList())
}

const restoreItems = () => {
  return bulkUnarchiveApi(props.moduleName, props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

const deleteItems = () => {
  return bulkPermanentDeleteApi(props.moduleName, props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

const bulkUpdate = (data) => {
  return bulkUpdateApi(props.moduleName, props.selectedItemIds, data).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

// Always called, even with an empty list, so a fully successful run clears any stale error banner.
const handleFailedResponse = (failed) => {
  const items = failed.map((f) => {
    if (f.subject || f.name) {
      return f
    }
    const i = props.selectedItemFullDetails.find((x) => x.id === f.id)
    return i ? { ...f, subject: i.subject, name: i.name } : f
  })
  emit('bulk-update-error', items)
}

const bulkDelete = () => {
  return bulkDeleteApi(props.moduleName, props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}
</script>
