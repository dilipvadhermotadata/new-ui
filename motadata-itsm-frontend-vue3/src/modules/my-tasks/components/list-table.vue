<template>
  <ResizableTable
    :disabled="!shouldShowHeader || !items.length"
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
          <td v-if="hasActions" key="action" class="sticky non-resizable" style="width: 180px">
            <div class="flex items-center">
              <span class="min-w-0 flex-1 text-ellipsis">
                {{ t('action') }}
              </span>
            </div>
          </td>
        </tr>
      </thead>
      <tbody>
        <slot
          v-for="(item, index) in items"
          :key="`row-${item.id || index}`"
          name="row"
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
import Pick from 'lodash/pick.js'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'MyTasksListTable',
  inheritAttrs: false,
})

const { t } = useI18n()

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
  hasActions: { type: Boolean, default: false },
})

const emit = defineEmits(['item-click'])
const attrs = useAttrs()
const instance = getCurrentInstance()
const columnWidths = ref([])

const rowSlotData = computed(() => ({
  ...props,
  ...attrs,
}))

const shouldShowHeader = computed(() => {
  if (props.selectedItemIds.length > 0) return false
  if (props.view === 'list') return true
  return false
})

const columnStyle = (column, index) => ({
  width: columnWidths.value[index] ? `${columnWidths.value[index]}px` : column.width,
  ...Pick(column, ['minWidth']),
})

const onRowClick = (item) => {
  if (props.view === 'split') emit('item-click', item)
}

watch(
  () => props.currentCursorPosition,
  (newValue, oldValue) => {
    if (newValue !== oldValue && newValue !== undefined) {
      const el = instance?.proxy?.$el || instance?.vnode?.el
      if (el) {
        const row = el.querySelector(`tr[data-index="${newValue}"]`)
        if (row) {
          requestAnimationFrame(() => {
            row.scrollIntoView({ behavior: 'smooth', block: 'center' })
          })
        }
      }
    }
  }
)
</script>
