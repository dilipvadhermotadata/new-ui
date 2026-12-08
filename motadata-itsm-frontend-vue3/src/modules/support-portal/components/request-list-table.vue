<template>
  <ResizableTable
    :disabled="!shouldShowHeader"
    sticky-headers
    :use-scroll="false"
    :min-height="0"
    :class="{ 'flex-1': !items.length && showNoData }"
    @resize-done="columnWidths = $event"
  >
    <table class="w-full item-list-table">
      <thead v-if="shouldShowHeader">
        <tr>
          <td v-if="selectable" class="checkbox sticky">
            <MCheckbox
              v-if="items.length > 0"
              :checked="selectedItemIds.length === items.length"
              @change="toggleSelectAll"
            />
          </td>
          <td
            v-for="(column, index) in columns"
            :key="column.key"
            class="sticky"
            :class="column.class"
            :style="columnStyle(column, index)"
            :data-initial-width="column.width"
            :align="column.align"
          >
            <div class="flex items-center">
              <span class="min-w-0 flex-1 text-ellipsis">
                {{ column.name }}
              </span>
              <MIcon
                v-if="column.sortable"
                class="cursor-pointer"
                :name="
                  sortedColumn
                    ? sortedColumn.replace('-', '') === column.key
                      ? /^-/.test(sortedColumn)
                        ? 'sort-up'
                        : 'sort-down'
                      : 'sort'
                    : 'sort'
                "
                @click="applySort(column.key)"
              />
            </div>
          </td>
        </tr>
      </thead>
      <tbody>
        <slot
          v-for="(item, index) in items"
          :key="item.id || index"
          name="row"
          :item="item"
          :column-widths="columnWidths"
          :on-row-click="onRowClick"
          :index="index"
          :update="($events) => update({ ...$events, type: item.type })"
          v-bind="rowSlotData"
        />
      </tbody>
    </table>
    <FlotoNoData v-if="!items.length && showNoData" :size="messageSize" />
  </ResizableTable>
</template>

<script setup>
import { ref, computed, watch, useAttrs, getCurrentInstance } from 'vue'
import ResizableTable from '@components/table/resizable-table.vue'
import Pick from 'lodash/pick'

defineOptions({
  name: 'RequestListTable',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  currentCursorPosition: { type: Number, default: undefined },
  selectable: { type: Boolean, required: true },
  items: { type: Array, default: () => [] },
  resourceName: { type: String, required: true },
  activeItem: { type: Object, default: null },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  toggleSelectItem: { type: Function, required: true },
  selectedItemIds: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  activateItem: { type: Function, default: undefined },
  edit: { type: Function, default: undefined },
  remove: { type: Function, default: undefined },
  update: { type: Function, default: undefined },
  sortedColumn: { type: String, default: undefined },
  applySort: { type: Function, default: undefined },
  showNoData: { type: Boolean, default: true },
  messageSize: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['item-click'])

// Reactive data
const columnWidths = ref([])

// Get attrs and instance
const attrs = useAttrs()
const instance = getCurrentInstance()

// Computed properties
const rowSlotData = computed(() => {
  return {
    ...props,
    ...attrs,
  }
})

const shouldShowHeader = computed(() => {
  if (props.selectedItemIds.length > 0) {
    return false
  }
  if (props.view === 'list') {
    return true
  }
  return false
})

// Watchers
watch(
  () => props.currentCursorPosition,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      let row = instance?.proxy?.$el?.querySelector(`tr[data-index="${newValue}"]`)
      if (row) {
        requestAnimationFrame(() => {
          row.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          })
          row = null
        })
      }
    }
  }
)

// Methods
const columnStyle = (column, index) => {
  return {
    width: `${columnWidths.value[index]}px`,
    ...Pick(column, ['minWidth']),
  }
}

const onRowClick = (item) => {
  if (props.view === 'split') {
    emit('item-click', item)
  }
}
</script>
