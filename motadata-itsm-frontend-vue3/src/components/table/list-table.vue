<template>
  <ResizableTable
    :disabled="!shouldShowHeader"
    sticky-headers
    :use-scroll="false"
    :min-height="0"
    :class="{ 'flex-1': !items.length && showNoData }"
    @resize-done="columnWidths = $event"
  >
    <table
      ref="tableRef"
      class="w-full item-list-table"
      :class="{ 'truncate-last-col': view !== 'split' }"
      @mouseover="handleCellMouseOver"
    >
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
              <span :id="`list-table-${column.name}`" class="min-w-0 flex-1 text-ellipsis">
                {{ column.name }}
              </span>
              <MIcon
                v-if="column.sortable"
                class="cursor-pointer ml-2 mr-2"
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
          :key="`row-${item.rowKey || item.id || index}`"
          name="row"
          v-bind="rowSlotData"
          :item="item"
          :columns="columns"
          :column-widths="columnWidths"
          :on-row-click="onRowClick"
          :index="index"
          :update="($events) => update({ ...$events, type: item.type }, item)"
          :selectable="selectable"
          :selected-item-ids="selectedItemIds"
          :toggle-select-item="toggleSelectItem"
          :activate-item="activateItem"
        />
      </tbody>
    </table>
    <FlotoNoData v-if="!items.length && showNoData" :size="messageSize" />
  </ResizableTable>
</template>

<script setup>
import { ref, computed, watch, useAttrs, getCurrentInstance } from 'vue'
import ResizableTable from '@/components/table/resizable-table.vue'
import Pick from 'lodash/pick.js'

// Component name
defineOptions({
  name: 'ListTable',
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

// Get attrs for spreading
const attrs = useAttrs()

// Get component instance for template ref access
const instance = getCurrentInstance()

// Local state
const columnWidths = ref([])
const tableRef = ref(null)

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

// Methods
const columnStyle = (column, index) => {
  return {
    width:
      columnWidths.value[index] !== undefined
        ? `${columnWidths.value[index]}px`
        : column.width || column.minWidth || '150px',
    ...Pick(column, ['minWidth']),
  }
}

const onRowClick = (item) => {
  if (props.view === 'split') {
    emit('item-click', item)
  }
}

/**
 * Check if an element's text is truncated (overflow with ellipsis)
 */
const isTextTruncated = (element) => {
  return element && element.scrollWidth > element.clientWidth
}

/**
 * Add tooltip to element if text is truncated and no title exists
 */
const addTooltipIfTruncated = (element) => {
  if (isTextTruncated(element) && !element.title) {
    element.title = element.textContent?.trim() || ''
  }
}

/**
 * Handle mouseover to add tooltip for truncated text in last column
 */
const handleCellMouseOver = (event) => {
  const td = event.target.closest('td')
  if (!td) return

  const tr = td.closest('tr')
  if (!tr?.closest('tbody')) return

  const tds = tr.querySelectorAll('td')
  const isLastColumn = tds.length > 0 && td === tds[tds.length - 1]
  if (!isLastColumn) return

  // Check the hovered element or its first child for truncation
  const elementToCheck = event.target === td ? td.firstElementChild : event.target
  addTooltipIfTruncated(elementToCheck || td)
}

// Watchers
watch(
  () => props.currentCursorPosition,
  (newValue, oldValue) => {
    if (newValue !== oldValue && newValue !== undefined) {
      // Use nextTick to ensure DOM is updated
      const el = instance?.proxy?.$el || instance?.vnode?.el
      if (el) {
        const row = el.querySelector(`tr[data-index="${newValue}"]`)
        if (row) {
          requestAnimationFrame(() => {
            row.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            })
          })
        }
      }
    }
  }
)
</script>
