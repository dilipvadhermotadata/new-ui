<template>
  <div class="pagination-bar">
    <div class="pagination-controls">
      <a-pagination
        :key="renderCount"
        :current="currentPage"
        :default-current="defaultValue"
        :default-page-size="defaultPageSize"
        :hide-on-single-page="hideOnSinglePage"
        :page-size="currentPageSize"
        :page-size-options="pageSizeOptions"
        :show-quick-jumper="showQuickJumper"
        :show-size-changer="showSizeChanger"
        :simple="simple"
        :size="size"
        :total="total"
        @change="handlePageChange"
        @showSizeChange="handlePageSizeChange"
      >
        <template v-if="$slots.buildOptionText" #buildOptionText="{ value }">
          <slot name="buildOptionText" :value="value">{{ value }}</slot>
        </template>
      </a-pagination>
      <small class="pagination-total">{{ t('items_per_page') }}</small>
    </div>
    <div v-if="showTotal" class="pagination-total">
      {{ showTotal(total, totalRange) }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Pagination as APagination } from 'ant-design-vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'MPagination',
})

// Composables
const { t } = useI18n()

// Define props
const props = defineProps({
  modelValue: { type: Number },
  defaultValue: {
    type: Number,
    default: 1,
  },
  defaultPageSize: {
    type: Number,
    default: 10,
  },
  hideOnSinglePage: {
    type: Boolean,
    default: true,
  },
  pageSize: { type: Number },
  pageSizeOptions: {
    type: Array,
    default: () => ['10', '25', '50', '100'],
  },
  showQuickJumper: { type: Boolean },
  showSizeChanger: {
    type: Boolean,
    default: true,
  },
  simple: { type: Boolean },
  size: { type: String },
  total: {
    type: Number,
    default: 0,
  },
  showTotal: { type: Function },
})

// Define emits
const emit = defineEmits(['update:modelValue', 'update:pageSize', 'change', 'showSizeChange'])

// Reactive state
const renderCount = ref(1)

// Computed properties
const currentPage = computed(() => props.modelValue || props.defaultValue)
const currentPageSize = computed(() => props.pageSize || props.defaultPageSize)
const totalRange = computed(() => {
  const start = (currentPage.value - 1) * currentPageSize.value + 1
  const end = Math.min(currentPage.value * currentPageSize.value, props.total)
  return props.total === 0 ? [0, 0] : [start, end]
})

// Methods
const handlePageChange = (page, pageSize) => {
  emit('update:modelValue', page) // Update v-model
  // antd fires change on size change too; that path is already covered by
  // update:pageSize/showSizeChange, so emitting here would double-fetch
  if (pageSize !== currentPageSize.value) {
    return
  }
  emit('change', page, pageSize)
}

const handlePageSizeChange = (current, pageSize) => {
  emit('update:pageSize', pageSize)
  emit('showSizeChange', current, pageSize)
  renderCount.value++
}

// Lifecycle hooks
onMounted(() => {
  const comboboxes = document.querySelectorAll('[role="combobox"]')
  comboboxes.forEach((el) => {
    el.setAttribute('aria-label', 'page size')
  })
})
</script>

<style lang="less" scoped>
.pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.pagination-controls {
  display: flex;
  align-items: center;
}

.pagination-total {
  margin-left: 16px;
  white-space: nowrap;
  color: var(--neutral-light);
}
</style>