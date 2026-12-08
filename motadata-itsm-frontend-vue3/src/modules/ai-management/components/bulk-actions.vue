<template>
  <BulkActionMenu :actions="actions">
    <template #archive="{ hide }">
      <Archive
        :module-name="moduleName"
        :resource-name="resourceName"
        :handle-archive-requests="bulkArchiveAgents"
        @trigger="hide"
      />
    </template>
    <template #delete="{ hide }">
      <Delete
        :module-name="moduleName"
        :resource-name="resourceName"
        :handle-delete-items="bulkDeleteAgents"
        @trigger="hide"
      />
    </template>
    <template #restore="{ hide }">
      <Restore
        :module-name="moduleName"
        :resource-name="resourceName"
        :handle-restore-items="bulkRestoreAgents"
        @trigger="hide"
      />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import { bulkDeleteApi, bulkRestoreApi, deleteAiModelApi } from '../ai-management-api'
import Archive from './action-menu-items/Archive.vue'
import Delete from './action-menu-items/Delete.vue'
import Restore from './action-menu-items/restore.vue'
import { successToast } from '@ui'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

defineOptions({
  name: 'AiBulkActions',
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
const { t } = useI18n()

const showArchiveConfirm = ref(false)
const isProcessingArchive = ref(false)

const actions = computed(() => {
  let list = ['archive']
  if (props.mode === 'archive') {
    list = ['restore', 'delete']
  }
  return list
})

const resourceName = computed(() => {
  return props.selectedItemIds.length === 1
    ? getItemName(props.selectedItemIds[0])
    : props.selectedItemIds.length + ' ' + t('items')
})

const handleArchiveClick = (hide) => {
  hide()
  setTimeout(() => {
    showArchiveConfirm.value = true
  }, 200)
}

const handleArchiveCancel = () => {
  showArchiveConfirm.value = false
}

const handleArchiveConfirm = async () => {
  isProcessingArchive.value = true
  try {
    await bulkArchiveAgents()
    showArchiveConfirm.value = false
  } finally {
    isProcessingArchive.value = false
  }
}

const bulkArchiveAgents = async () => {
  return deleteAiModelApi(props.moduleName, props.selectedItemIds).then(() => {
    props.refreshList()
  })
}

const bulkRestoreAgents = async () => {
  return bulkRestoreApi(props.moduleName, props.selectedItemIds).then(() => props.refreshList())
}

const bulkDeleteAgents = async () => {
  return bulkDeleteApi(props.moduleName, props.selectedItemIds).then((response) => {
    emit('bulk-update-error', response.failed || [])
    props.refreshList()
  })
}

const getItemName = (id) => {
  const item =
    props.selectedItemFullDetails.find((x) => x.id === id) ||
    props.items.find((x) => x.id === id) ||
    {}
  return item.name || item.title || item.subject || `#${id}`
}
</script>
