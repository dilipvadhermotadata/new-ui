<template>
  <BulkActionMenu :actions="actions">
    <template #bulk-update="{ hide }">
      <FlotoAnchorLink :aria-label="t('update')" @click="handleUpdateTrigger(hide)">
        <MIcon name="sync" class="text-primary mr-2" />
        <span class="ml-1 action-menu-text">
          {{ t('update') }}
        </span>
      </FlotoAnchorLink>
    </template>
    <template v-slot:delete="{ hide }">
      <Delete :type="type" :bulk-delete-items="bulkDelete" @trigger="hide" />
    </template>
    <template v-slot:restore="{ hide }">
      <Restore :type="type" :bulk-restore-items="restoreUsers" @trigger="hide" />
    </template>
    <template v-slot:block="{ hide }">
      <Block :type="type" :bulk-block-items="blockUsers" @trigger="hide" />
    </template>
    <template v-slot:unblock="{ hide }">
      <Unblock :type="type" :bulk-unblock-items="unblockUsers" @trigger="hide" />
    </template>
    <template v-slot:clear-details="{ hide }">
      <ClearDetails :type="type" :bulk-clear-details-items="clearDetailsUsers" @trigger="hide" />
    </template>
    <template v-slot:convert-user="{ hide }">
      <ConvertUser :type="type" :bulk-convert-users="bulkConvertUsers" @trigger="hide" />
    </template>
  </BulkActionMenu>
  <Update
    v-if="canEditUser"
    ref="updateRef"
    :type="type"
    :selected-ids="selectedItemIds"
    @done="refreshList"
    @bulk-update-error="handleFailedResponse"
  />
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BulkActionMenu from '@components/bulk-action-menu.vue'
import {
  restoreUsersApi,
  bulkDeleteUserApi,
  blockUsersApi,
  bulkUpdateApi,
  bulkConvertUsersApi,
} from '../users-api'
import Delete from './action-menu-items/delete.vue'
import Restore from './action-menu-items/restore.vue'
import Block from './action-menu-items/block.vue'
import Unblock from './action-menu-items/unblock.vue'
import ClearDetails from './action-menu-items/clear-details.vue'
import ConvertUser from './action-menu-items/convert-user.vue'
import Update from './action-menu-items/update.vue'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  items: { type: Array, required: true },
  filter: { type: String, default: undefined },
  type: { type: String, required: true },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  canArchiveUser: { type: Boolean, required: true },
  canRestoreUser: { type: Boolean, required: true },
  canBlockUnblockUser: { type: Boolean, required: true },
  canClearUser: { type: Boolean, required: true },
  canConvertUser: { type: Boolean, required: true },
  canEditUser: { type: Boolean, default: false },
})

const emit = defineEmits(['bulk-update-error'])

const { t } = useI18n()

const updateRef = ref(null)

const actions = computed(() => {
  let list = []
  switch (props.filter) {
    case 'archived':
      list = ['restore', 'clear-details']
      break
    case 'blocked':
      list = ['unblock', 'delete']
      break
    case 'unblocked':
      list = ['bulk-update', 'block', 'delete']
      break
    default:
      list = ['bulk-update', 'block', 'delete', 'convert-user']
      break
  }
  if (!props.canEditUser) {
    list = list.filter((a) => a !== 'bulk-update')
  }
  if (!props.canArchiveUser) {
    list = list.filter((a) => a !== 'delete')
  }
  if (!props.canRestoreUser) {
    list = list.filter((a) => a !== 'restore')
  }
  if (!props.canBlockUnblockUser) {
    list = list.filter((a) => ['block', 'unblock'].indexOf(a) === -1)
  }
  if (!props.canClearUser) {
    list = list.filter((a) => a !== 'clear-details')
  }
  if (!props.canConvertUser) {
    list = list.filter((a) => a !== 'convert-user')
  }
  return list
})

function handleUpdateTrigger(hide) {
  hide()
  // let the dropdown finish collapsing before the drawer takes focus
  setTimeout(() => {
    updateRef.value?.open()
  }, 400)
}

function restoreUsers() {
  return restoreUsersApi(props.type, props.selectedItemIds, {}).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function bulkDelete() {
  return bulkDeleteUserApi(props.type, props.selectedItemIds).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function blockUsers() {
  return blockUsersApi(props.type, props.selectedItemIds, true).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function unblockUsers() {
  return blockUsersApi(props.type, props.selectedItemIds, false).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function clearDetailsUsers(fields) {
  if (fields && fields.length) {
    const data = {}
    fields.forEach((field) => {
      data[field] = ''
    })
    return bulkUpdateApi(props.type, props.selectedItemIds, data).then((response) => {
      handleFailedResponse(response.failed || [])
      props.refreshList()
    })
  } else {
    return Promise.resolve()
  }
}

function bulkConvertUsers() {
  return bulkConvertUsersApi(
    props.type,
    props.selectedItemIds,
    props.type === 'technician' ? 'requester' : 'technician'
  ).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
}

function handleFailedResponse(failed) {
  const items = failed
    .map((f) => {
      const i = props.selectedItemFullDetails.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}
</script>
