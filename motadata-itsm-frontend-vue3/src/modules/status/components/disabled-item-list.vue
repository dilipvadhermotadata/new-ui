<template>
  <div>
    <SortableListItem
      v-for="(item, index) in items"
      :key="item.id"
      disabled
      use-margin
      :use-seperator="false"
      use-bg
    >
      <StatusItem
        :status="item"
        :module-name="moduleName"
        :use-sla="(decideUseSlaFn && decideUseSlaFn(index)) || useSla"
        :hide-default-action="hideDefaultAction"
        @update="$emit('update', $event)"
      />
    </SortableListItem>
  </div>
</template>

<script setup>
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import StatusItem from './status-item.vue'

defineOptions({
  name: 'DisabledItemList',
})

defineProps({
  items: {
    type: Array,
    default() {
      return []
    },
  },
  useSla: { type: Boolean, default: false },
  decideUseSlaFn: { type: Function, default: undefined },
  hideDefaultAction: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
})

defineEmits(['update'])
</script>
