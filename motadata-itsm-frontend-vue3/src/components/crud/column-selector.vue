<template>
  <FlotoScrollDropdown
    ref="dropdownRef"
    :options="availableColumns"
    avoid-keyboard-navigation
    placement="bottomRight"
  >
    <template v-slot:trigger="triggerSlotData">
      <slot name="trigger" v-bind="triggerSlotData">
        <span @click="triggerSlotData.toggle">
          <MTooltip>
            <template v-slot:trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :aria-label="`${t('column_selection')}`"
                :shadow="false"
              >
                <MIcon name="table" size="md" />
              </MButton>
            </template>
            {{ t('column_selection') }}
          </MTooltip>
        </span>
      </slot>
    </template>
    <!-- Selected Columns Section -->
    <SortableList
      :model-value="selectedColumns"
      tag="div"
      handle=".drag-handle"
      class="ant-dropdown-menu"
      style="box-shadow: none"
      @update="handleOrderChange"
    >
      <template v-slot:item="{ item }">
        <div class="ant-dropdown-menu-item scroll-dropdown-menu-item flex items-center pl-1">
          <MIcon name="arrows" class="cursor-move drag-handle mx-1" />
          <MCheckbox :checked="true" @change="changeSelectedColumn($event, item)">
            {{ item.name }}
          </MCheckbox>
        </div>
      </template>
    </SortableList>

    <!-- Divider -->
    <MDivider class="my-2 dropdown-divider" />

    <!-- Search Section -->
    <div class="px-3">
      <MInput v-model="searchTerm" class="search-box" auto-focus :placeholder="t('search')">
        <template v-slot:prefix>
          <MIcon name="search" />
        </template>
      </MInput>
    </div>

    <!-- Available Columns Section -->
    <MMenu class="ant-dropdown-menu">
      <MMenuItem
        v-for="item in filteredRemainingColumns"
        :key="item.key"
        class="ant-dropdown-menu-item scroll-dropdown-menu-item flex items-center"
      >
        <MCheckbox
          :checked="false"
          :disabled="item.disabled || maxSelectable <= selectedColumns.length"
          @change="changeSelectedColumn($event, item)"
        >
          {{ item.name }}
        </MCheckbox>
      </MMenuItem>
    </MMenu>
    <!-- Apply Button -->
    <template v-slot:after-menu>
      <div class="flex justify-end py-2 px-2">
        <MButton :aria-label="t('apply')" size="small" outline @click="apply">
          {{ t('apply') }}
        </MButton>
      </div>
    </template>
  </FlotoScrollDropdown>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import UniqBy from 'lodash/uniqBy'
import SortableList from '@components/sortable/sortable-list.vue'

// Define component name
defineOptions({
  name: 'ColumnSelector',
})

// Props
const props = defineProps({
  availableColumns: {
    type: Array,
    required: true,
  },
  columnOrder: {
    type: Array,
    required: true,
  },
  modelValue: {
    type: Array,
    default: () => [],
  },
  maxSelectable: {
    type: Number,
    default: 15,
  },
})

// Emit
const emit = defineEmits(['update:modelValue', 'change'])

// Composables
const { t } = useI18n()

// Template refs
const dropdownRef = ref(null)

// Reactive data
const selectedColumns = ref([])
const searchTerm = ref('')

// Computed properties
const filteredRemainingColumns = computed(() => {
  if (searchTerm.value) {
    return remainingColumns.value.filter(
      (x) => x.name.toLowerCase().indexOf(searchTerm.value.toLowerCase()) >= 0
    )
  }
  return remainingColumns.value
})

const remainingColumns = computed(() => {
  const selectedKeys = selectedColumns.value.map((c) => c.key)
  return props.availableColumns.filter((c) => {
    return selectedKeys.indexOf(c.key) === -1 && c.disabled !== true
  })
})

const disabledColumns = computed(() => {
  const selectedKeys = props.columnOrder
  return props.availableColumns.filter((c) => {
    return selectedKeys.indexOf(c.key) >= 0 && c.disabled
  })
})

// Initialize selected columns based on column order
const initializeSelectedColumns = () => {
  selectedColumns.value = props.columnOrder
    .map((c) => {
      return props.availableColumns.find((x) => c === x.key && x.disabled !== true)
    })
    .filter(Boolean)
}

// Watchers
watch(
  () => props.columnOrder,
  () => {
    initializeSelectedColumns()
  },
  { immediate: true }
)

watch(
  () => props.availableColumns,
  () => {
    initializeSelectedColumns()
  },
  { deep: true }
)

// Methods
const handleOrderChange = ({ items }) => {
  selectedColumns.value = items
}

const isSelected = (name) => {
  return !!selectedColumns.value.find((c) => c.name === name)
}

const changeSelectedColumn = (isSelected, column) => {
  if (isSelected) {
    // Add column to selected
    selectedColumns.value = [...selectedColumns.value, column]
  } else {
    // Remove column from selected
    selectedColumns.value = selectedColumns.value.filter((c) => c.key !== column.key)
  }
}

const apply = () => {
  // Combine disabled columns with selected columns
  const finalColumns = UniqBy([...disabledColumns.value, ...selectedColumns.value], 'key')

  // Emit change event (following Vue 2 pattern)
  emit('change', finalColumns)
  // emit('update:modelValue', finalColumns)

  // Hide dropdown
  if (dropdownRef.value) {
    dropdownRef.value.hide()
  }
}

// Expose methods if needed by parent
defineExpose({
  apply,
  isSelected,
})
</script>

<style lang="less" scoped>
.search-box {
  margin-bottom: 8px;
  background-color: var(--page-background-color) !important;
  max-width: 100%;
}

.ant-dropdown-menu {
  overflow: visible;
}

.scroll-dropdown-menu-item {
  padding: 8px 12px;
  cursor: pointer;
  border-radius: 4px;
  transition: background-color 0.2s;

  &:hover {
    background-color: var(--neutral-lightest);
  }
}
</style>
