<template>
  <a-list
    :bordered="bordered"
    :dataSource="data"
    :grid="gridProps"
    :itemLayout="itemLayout"
    :locale="locale"
    :pagination="pagination"
    :position="paginationPosition"
    :rowKey="rowKey"
    :split="split"
  >
    <template #header v-if="$slots.header">
      <slot name="header" />
    </template>
    <template #renderItem="{ item }">
      <slot :item="item" name="item" />
    </template>
    <template #loadMore v-if="$slots.loadMore">
      <slot name="loadMore" />
    </template>
    <template #footer v-if="$slots.footer">
      <slot name="footer" />
    </template>
  </a-list>
</template>

<script setup>
import { computed } from 'vue'
import { List as AList } from 'ant-design-vue'

defineOptions({
  name: 'MList',
})

const props = defineProps({
  data: {
    type: Array,
    required: true,
  },
  bordered: {
    type: Boolean,
    default: false,
  },
  itemLayout: {
    type: String,
    default: 'horizontal',
  },
  locale: {
    type: String,
  },
  pagination: {
    type: [Boolean, Object],
    default: false,
  },
  split: {
    type: Boolean,
  },
  rowKey: {
    type: Function,
    default: ({ key, id }) => key || id,
  },
  paginationPosition: {
    type: String,
  },
  grid: {
    type: Object,
  },
})

const gridProps = computed(() => {
  return props.grid || undefined
})
</script>
