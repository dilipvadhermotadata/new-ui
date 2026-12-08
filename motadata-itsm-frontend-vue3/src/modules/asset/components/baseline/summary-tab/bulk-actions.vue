<template>
  <div class="inline-block">
    <BulkActionMenu :actions="actions" ref="bulkActionMenu">
      <template v-slot:approval>
        <a @click="triggerApproval" class="flex items-center">
          <MIcon name="check" class="!text-primary" />
          <span class="ml-1 text-primary">
            {{ tc('approve') }}
          </span>
        </a>
      </template>
      <template v-slot:reject>
        <a @click="triggerReject" class="flex items-center">
          <MIcon name="times" class="text-neutral-light mr-2 ml-1" />
          <span class="ml-1 text-primary">
            {{ tc('reject') }}
          </span>
        </a>
      </template>
    </BulkActionMenu>
    <VarianceApprovalDrawer
      ref="approvalDrawer"
      :items="items"
      :resource="resource"
      :resource-id="resourceId"
      :variance="variance"
      :selected-items-id="selectedItemIds"
      bulk-action
      @refresh="$emit('refresh')"
    >
      <span class="hidden"></span>
    </VarianceApprovalDrawer>
    <VarianceRejectionDrawer
      ref="rejectionDrawer"
      :items="items"
      :resource="resource"
      :resource-id="resourceId"
      :variance="variance"
      :selected-items-id="selectedItemIds"
      bulk-action
      @refresh="$emit('refresh')"
    >
      <span class="hidden"></span>
    </VarianceRejectionDrawer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BulkActionMenu from '@components/bulk-action-menu.vue'
import VarianceApprovalDrawer from './variance-approval-drawer.vue'
import VarianceRejectionDrawer from './variance-rejection-drawer.vue'

defineOptions({ name: 'BulkActions' })

const props = defineProps({
  items: { type: Array, required: true },
  selectedItemIds: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  refreshList: { type: Function, required: true },
  variance: {
    type: Array,
    default: undefined,
  },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
})

const emit = defineEmits(['refresh'])

const { tc } = useI18n()

const actions = ['approval', 'reject']
const approvalDrawer = ref(null)
const rejectionDrawer = ref(null)
const bulkActionMenu = ref(null)

function triggerApproval() {
  bulkActionMenu.value?.hide()
  approvalDrawer.value?.triggerHistory()
}

function triggerReject() {
  bulkActionMenu.value?.hide()
  rejectionDrawer.value?.triggerHistory()
}

function unselectAll() {
  props.toggleSelectAll()
}

defineExpose({
  unselectAll,
})
</script>
