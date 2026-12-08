<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:update="{ hide }">
      <FlotoAnchorLink :aria-label="tc('edit')" @click="openUpdateDrawer(hide)">
        <MIcon name="sync" class="action-menu-icon" />
        <span class="ml-1 action-menu-text">
          {{ tc('update') }}
        </span>
      </FlotoAnchorLink>
    </template>
  </BulkActionMenu>
  <Update
    ref="updateRef"
    :module-name="moduleName"
    :resource-id="resourceId"
    :selected-ids="selectedItemIds"
    @done="handleActionDone"
    @bulk-update-error="handleFailedResponse"
  />
</template>

<script setup>
import { computed, ref } from 'vue' // Added ref
import BulkActionMenu from '@components/bulk-action-menu.vue'
import Update from './update.vue'
import { bulkUpdateApi } from '../../project-api'
import { useI18n } from '@/composables/useI18n' // Added useI18n

const { tc } = useI18n()
const updateRef = ref(null)

const props = defineProps({
  moduleName: { type: String, required: true },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  resourceId: { type: Number, default: undefined },
})

const emit = defineEmits(['bulk-update-error'])

// Computed
const actions = computed(() => {
  return ['update']
})

// Methods
const unselectAll = () => {
  props.toggleSelectAll()
}

const openUpdateDrawer = (hideMenu) => {
  hideMenu()
  updateRef.value.open()
}

const handleActionDone = () => {
  props.refreshList()
}

const bulkUpdate = (data) => {
  return bulkUpdateApi(props.moduleName, props.selectedItemIds, data).then((response) => {
    handleFailedResponse(response.failed || [])
    props.refreshList()
  })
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
</script>
