<template>
  <div ref="columnContainer" class="flex flex-col min-h-0 flex-1">
    <div ref="scrollContainer" class="flex flex-col min-h-0 overflow-y-auto">
      <div
        v-for="singleItem in items"
        :key="singleItem.id"
        class="task-unit cursor-default"
        :size="4"
      >
        <KanbanItem
          :item="singleItem"
          :module-name="moduleName"
          :is-editing="editingItem && editingItem.id === singleItem.id"
          @edit="handleItemEdit"
          @delete="confirmDeleteTask(singleItem.id)"
        />
      </div>
      <div
        v-if="items.length > 0 && items.length < total"
        class="py-2 w-full justify-center items-center flex"
      >
        <IntersectionObserver :threshold="1" @is-visible="handleVisible" />
        <span v-if="loading" class="text-neutral-light">Loading more...</span>
      </div>
    </div>
    <KanbanEditModal
      v-if="editingItem"
      :module-name="moduleName"
      :editing-item="editingItem"
      :processing="processing"
      @change="editingItem = $event"
      @cancel="editingItem = null"
      @submit="handleSubmit"
      @delete="handleDelete"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { findIndex } from 'lodash-es'
import IntersectionObserver from '@/components/intersection-observer.vue'
import KanbanItem from './kanban-item.vue'
import KanbanEditModal from './kanban-edit-modal.vue'

const props = defineProps({
  fetchFn: { type: Function, required: true },
  updateFn: { type: Function, required: true },
  moduleName: { type: String, required: true },
  columnKey: { type: [Number, String], required: true },
  pageSize: { type: Number, default: 10 },
})

const emit = defineEmits(['start-dragging', 'stop-dragging', 'total-items', 'refresh-column'])

const columnContainer = ref(null)
const scrollContainer = ref(null)
const items = ref([])
const loading = ref(true)
const processing = ref(false)
const total = ref(null)
const activePageSize = ref(props.pageSize)
const currentPage = ref(1)
const editingItem = ref(null)

const offset = computed(() => getOffset(currentPage.value))
const hasMoreItem = computed(
  () => currentPage.value < Math.ceil(total.value / activePageSize.value)
)

const getOffset = (pageNo) => {
  return activePageSize.value * (pageNo - 1)
}

const handleVisible = () => {
  if (items.value.length >= total.value || loading.value) {
    return
  }
  loading.value = true
  getItems(currentPage.value + 1)
}

const getItems = (pageNo) => {
  return props
    .fetchFn(activePageSize.value, getOffset(pageNo))
    .then((response) => {
      const { items: newItems, total: totalCount } = response
      const allItems = (items.value || []).concat(newItems || [])
      items.value = allItems
      total.value = totalCount || 0
      currentPage.value = pageNo
      loading.value = false
      processing.value = false
      emit('total-items', {
        [props.columnKey]: total.value,
      })
    })
    .catch((error) => {
      loading.value = false
      processing.value = false
      console.error('Error loading kanban items:', error)
      return { items: [], total: 0 }
    })
}

const handleItemEdit = (item) => {
  editingItem.value = item
}

const handleDelete = () => {
  emit('refresh-column', editingItem.value.statusId)
  editingItem.value = null
}

const handleSubmit = () => {
  processing.value = true
  const index = findIndex(items.value, { id: editingItem.value.id })
  if (index !== -1) {
    const prevData = items.value[index]
    const statusIsUpdated = prevData.statusId !== editingItem.value.statusId
    props
      .updateFn(editingItem.value)
      .then((data) => {
        if (statusIsUpdated) {
          items.value = [...items.value.slice(0, index), ...items.value.slice(index + 1)]
          total.value = total.value - 1
          emit('total-items', {
            [props.columnKey]: total.value,
          })
          emit('refresh-column', data.statusId)
        } else {
          items.value = [
            ...items.value.slice(0, index),
            editingItem.value,
            ...items.value.slice(index + 1),
          ]
        }
      })
      .finally(() => {
        editingItem.value = null
        processing.value = false
      })
  }
}

// Initialize
onMounted(() => {
  getItems(1)
})
</script>

<style lang="less" scoped>
.task-unit {
  padding: 0;
  margin-bottom: 8px;
  transition: opacity 0.2s;

  &[draggable='true'] {
    cursor: move;
  }

  &:active[draggable='true'] {
    opacity: 0.5;
  }
}

.kanban-drop-zone {
  min-height: 100px;
  transition: background-color 0.2s;

  &.drag-over {
    background-color: rgba(var(--primary-rgb), 0.1);
  }
}
</style>
