<template>
  <BulkActionMenu :actions="actions">
    <template #enable="{ hide }">
      <Enable :handle-enable-items="bulkEnable" @trigger="hide" @done="handleActionDone" />
    </template>
    <template #disable="{ hide }">
      <Disable :handle-disable-items="bulkDisable" @trigger="hide" @done="handleActionDone" />
    </template>
    <template #delete="{ hide }">
      <Delete :handle-delete-items="bulkDelete" @trigger="hide" @done="handleActionDone" />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import Delete from './delete.vue'
import Disable from './disable.vue'
import Enable from './enable.vue'
import {
  bulkDeleteFormRuleApi,
  bulkDisableFormRuleApi,
  bulkEnableFormRuleApi,
} from '@modules/form-rules/form-rules-api'

defineOptions({ name: 'FormRuleBulkActions' })

const props = defineProps({
  items: { type: Array, required: true },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, default: () => [] },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  moduleName: { type: String, required: true },
})

const actions = ['enable', 'disable', 'delete']

const unselectAll = () => {
  props.toggleSelectAll()
}

// Single source of refresh: the action components emit `done` only AFTER their
// handler promise resolves, so refreshing here fetches the post-mutation state.
const handleActionDone = () => {
  props.refreshList()
}

const bulkDelete = () => {
  return bulkDeleteFormRuleApi(props.moduleName, props.selectedItemIds)
}

const bulkDisable = () => {
  return bulkDisableFormRuleApi(props.moduleName, props.selectedItemIds, true)
}

const bulkEnable = () => {
  return bulkEnableFormRuleApi(props.moduleName, props.selectedItemIds)
}
</script>
