<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:update="{ hide }">
      <FlotoAnchorLink :aria-label="tc('update')" @click="handleUpdateTrigger(hide)">
        <MIcon name="sync" class="action-menu-icon" />
        <span class="ml-1 action-menu-text">{{ tc('update') }}</span>
      </FlotoAnchorLink>
    </template>
    <template v-slot:archive="{ hide }">
      <Archive
        :module-name="moduleName"
        :count="selectedItemIds.length"
        :handle-archive-items="bulkDelete"
        @trigger="hide"
      />
    </template>
    <template v-slot:restore="{ hide }">
      <Restore
        :module-name="moduleName"
        :count="selectedItemIds.length"
        :handle-restore-items="restoreItems"
        @trigger="hide"
      />
    </template>
    <template v-slot:delete="{ hide }">
      <Delete
        :module-name="moduleName"
        :count="selectedItemIds.length"
        :handle-delete-items="deleteItems"
        @trigger="hide"
      />
    </template>
  </BulkActionMenu>

  <!-- Drawer components -->
  <Update
    ref="updateRef"
    :module-name="moduleName"
    :selected-ids="selectedItemIds"
    @done="handleActionDone"
    @bulk-update-error="handleFailedResponse"
  />
</template>

<script setup>
/**
 * Project Bulk Actions Component
 * Handles bulk operations for project items
 */
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Pick from 'lodash/pick'
import { useAuthComputed } from '@/state/auth/helpers'
import { useFormComputed } from '@/state/form/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import BulkActionMenu from '@components/bulk-action-menu.vue'
import {
  bulkUpdateApi,
  bulkUnarchiveApi,
  bulkDeleteApi,
  bulkPermanentDeleteApi,
} from '../project-api'
import Restore from './action-menu-items/restore.vue'
import Update from './action-menu-items/update.vue'
import Delete from './action-menu-items/delete.vue'
import Archive from './action-menu-items/archive.vue'

defineOptions({
  name: 'ProjectBulkActions',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  mode: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  items: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
})

const emit = defineEmits(['bulk-update-error'])

const { t, tc } = useI18n()

const authComputed = useAuthComputed()
const { projectForm } = useFormComputed()
const { preferences } = usePreferenceComputed()

const updateRef = ref(null)

const actions = computed(() => {
  let actionsList = ['update']
  actionsList = actionsList.concat('archive')
  if (props.mode === 'archive') {
    actionsList = ['restore', 'delete']
  }
  return actionsList
})

const handleActionDone = () => {
  props.refreshList()
}

const handleUpdateTrigger = (hide) => {
  hide() // Hide the dropdown
  setTimeout(() => {
    updateRef.value?.open?.()
  }, 400)
}

const handleFailedResponse = (failed) => {
  const items = failed
    .map((f) => {
      const i = props.selectedItemFullDetails.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.subject,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}

const bulkDelete = (data) => {
  return bulkDeleteApi(props.selectedItemIds, {
    archiveTask: data,
  }).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

const restoreItems = () => {
  return bulkUnarchiveApi(props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

const deleteItems = () => {
  return bulkPermanentDeleteApi(props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}
</script>
