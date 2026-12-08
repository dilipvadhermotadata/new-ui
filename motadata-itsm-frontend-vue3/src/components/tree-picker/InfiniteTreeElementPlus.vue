<template>
  <div
    class="flex flex-1 flex-col min-h-0 overflow-auto hierarchy-explorer tree-container"
    @keydown="handleKeyDown"
    tabindex="0"
    role="application"
    aria-label="Tree picker"
  >
    <VirtualTree
      ref="treeRef"
      :data="treeData"
      :height="treeHeight"
      :item-height="rowHeight"
      :key-field="keyField"
      :label-field="'name'"
      :children-field="'children'"
      :expanded-keys="expandedKeys"
      :selected-keys="selectedKeys"
      :multiple="multiple"
      :search-term="searchTerm"
      :value="normalizedValue"
      :auto-expand-to-selection="true"
      :disabled="
        (data) => {
          if (!data) return false
          if (props.onlyLeafNodeSelectable && data.children && data.children.length > 0) {
            return true
          }
          return data.disabled || false
        }
      "
      @node-click="handleNodeClick"
      @node-expand="handleNodeExpand"
      @node-collapse="handleNodeCollapse"
      @update:expanded-keys="handleExpandedKeysUpdate"
      @update:selected-keys="handleSelectedKeysUpdate"
    >
      <template #expand-icon="slotProps">
        <slot name="expand-icon" v-bind="slotProps" />
      </template>
      <template #default="{ data }">
        <slot :item="data" :data="data" :tree="treeInstance">
          <div class="flex items-center w-full" :class="{ 'selected-item': isItemSelected(data) }">
            <span v-if="searchTerm" v-html="highlightText(data.name, searchTerm)"></span>
            <span v-else>{{ data.name }}</span>
          </div>
        </slot>
      </template>
    </VirtualTree>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import VirtualTree from './VirtualTree.vue'
import { debounce, isEqual, uniqBy } from 'lodash-es'

// Props - maintaining same API as Vue 2 version
const props = defineProps({
  keyField: {
    type: String,
    default: 'id',
  },
  openIds: {
    type: Array,
    default: () => [],
  },
  data: {
    type: Array,
    default: () => [],
  },
  rowHeight: {
    type: Number,
    default: 46,
  },
  modelValue: {
    type: [Object, Array, Number, String],
    default: undefined,
  },
  value: {
    type: [Object, Array, Number, String],
    default: undefined,
  },
  searchTerm: {
    type: String,
    default: undefined,
  },
  filterFn: {
    type: Function,
    default: undefined,
  },
  nodeFields: {
    type: Array,
    default: () => ['name'],
  },
  maxLevel: {
    type: Number,
    default: 5,
  },
  withBg: {
    type: Boolean,
    default: true,
  },
  onlyLeafNodeSelectable: {
    type: Boolean,
    default: false,
  },
  immediateLoadData: {
    type: Boolean,
    default: true,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  hiddenOptionsKeys: {
    type: Array,
    default: () => [],
  },
  visibleOptionsKeys: {
    type: Array,
    default: () => [],
  },
  expandedKeys: {
    type: Array,
    default: () => [],
  },
})

// Emits
const emit = defineEmits(['escape', 'update:expandedKeys', 'update:modelValue'])

// Refs
const treeRef = ref(null)
const selectedItem = ref(null)
const currentNodeKey = ref(null)

// Use external expandedKeys from props, with internal fallback
const internalExpandedKeys = ref([...props.expandedKeys])
const expandedKeys = computed({
  get: () => (props.expandedKeys.length > 0 ? props.expandedKeys : internalExpandedKeys.value),
  set: (value) => {
    internalExpandedKeys.value = value
    emit('update:expandedKeys', value)
  },
})

// Computed
const treeHeight = computed(() => 300) // Default height, can be made configurable

// Normalized v-model for VirtualTree value prop
const normalizedValue = computed(() => {
  return props.modelValue !== undefined ? props.modelValue : props.value
})

// Derive selected keys directly from current v-model for persistence.
// NOTE: parents (e.g. FlotoTreePicker in `multiple` mode) pass `value` as an
// array of full option objects, not raw IDs. Calling String() on an object
// yields "[object Object]", which never matches a tree node key — so selected
// items were not highlighted. Extract the key via keyField/id when the entry
// is an object; fall back to String() for primitive IDs.
const selectedKeys = computed(() => {
  const v = props.modelValue !== undefined ? props.modelValue : props.value
  if (v === undefined || v === null) return []
  const toKey = (item) =>
    item && typeof item === 'object'
      ? String(item[props.keyField] ?? item.id ?? item)
      : String(item)
  return Array.isArray(v) ? v.map(toKey) : [toKey(v)]
})

const multiple = computed(() => props.multiple || false)

const treeProps = computed(() => ({
  value: props.keyField,
  label: 'name',
  children: 'children',
  disabled: (data) => {
    if (!data) return false
    if (props.onlyLeafNodeSelectable && data.children && data.children.length > 0) {
      return true
    }
    return data.disabled || false
  },
}))

const treeData = computed(() => {
  if (!props.data || !Array.isArray(props.data)) {
    return []
  }

  return filterVisibleNodes(props.data)
})

// Tree instance for API compatibility
const treeInstance = computed(() => ({
  // Element Plus Tree V2 methods mapped to infinite-tree API
  getNodeById: (id) => {
    return treeRef.value?.getNode(id)
  },
  openNode: (node) => {
    const nodeKey = typeof node === 'object' ? node[props.keyField] : node
    treeRef.value?.expandNode(nodeKey)
  },
  closeNode: (node) => {
    const nodeKey = typeof node === 'object' ? node[props.keyField] : node
    treeRef.value?.collapseNode(nodeKey)
  },
  selectNode: (node) => {
    const nodeKey = typeof node === 'object' ? node[props.keyField] : node
    treeRef.value?.setCurrentKey(nodeKey)
  },
  getSelectedNode: () => {
    return treeRef.value?.getCurrentNode()
  },
  getSelectedIndex: () => {
    // Element Plus doesn't have direct index access, return 0 for compatibility
    return 0
  },
  filtered: computed(() => !!props.searchTerm),
  nodes: computed(() => treeData.value),
  updateNode: (node) => {
    // Element Plus handles updates automatically through reactivity
    nextTick(() => {
      // Force update if needed
    })
  },
  scrollToNode: (node) => {
    const nodeKey = typeof node === 'object' ? node[props.keyField] : node
    treeRef.value?.scrollToNode(nodeKey)
  },
  scrollTop: (value) => {
    if (value !== undefined) {
      treeRef.value?.scrollTo(value)
    }
    return 0 // Element Plus doesn't expose scroll position
  },
  destroy: () => {
    // Cleanup handled by Vue 3 lifecycle
  },
  emit: (event, data) => {
    emit(event, data)
  },
}))

// Methods
const findNodeById = (nodes, id, keyField) => {
  if (!nodes || !Array.isArray(nodes)) return null

  for (const node of nodes) {
    if (node[keyField] === id) {
      return node
    }
    if (node.children && node.children.length > 0) {
      const found = findNodeById(node.children, id, keyField)
      if (found) return found
    }
  }
  return null
}

const filterVisibleNodes = (nodes) => {
  if (!nodes) return []

  return nodes
    .filter((node) => {
      if (props.hiddenOptionsKeys.length) {
        return !props.hiddenOptionsKeys.includes(node[props.keyField])
      }
      if (props.visibleOptionsKeys.length) {
        return props.visibleOptionsKeys.includes(node[props.keyField])
      }
      return !node.disabled
    })
    .map((node) => ({
      ...node,
      children: node.children ? filterVisibleNodes(node.children) : undefined,
    }))
}

const filterMethod = (query, node) => {
  if (!query) return true

  if (props.filterFn) {
    return props.filterFn(node, query)
  }

  return node.name?.toLowerCase().includes(query.toLowerCase())
}

const highlightText = (text, term) => {
  if (!term || !text) return text

  // Escape special regex characters
  const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const regex = new RegExp(`(${escapedTerm})`, 'gi')
  return text.replace(
    regex,
    "<mark class='bg-yellow-200 text-yellow-800 font-semibold px-1 rounded'>$1</mark>"
  )
}

const isItemSelected = (item) => {
  if (!item || !props.value) return false

  const itemId = item[props.keyField]

  if (props.multiple && Array.isArray(props.value)) {
    // For multiple selection, props.value could be an array of objects or IDs
    return props.value.some((selectedItem) => {
      if (selectedItem && typeof selectedItem === 'object') {
        return selectedItem[props.keyField] === itemId
      } else {
        return selectedItem === itemId
      }
    })
  } else if (!props.multiple) {
    if (typeof props.value === 'object' && props.value !== null) {
      return props.value[props.keyField] === itemId
    } else {
      return props.value === itemId
    }
  }

  return false
}

const handleNodeClick = (data, node) => {
  const startTime = performance.now()

  if (!data) return

  if (props.onlyLeafNodeSelectable && data.children && data.children.length > 0) {
    return // Don't select non-leaf nodes
  }

  if (props.multiple) {
    // Toggle selection: always work with an array of IDs
    const itemId = data[props.keyField]
    const currentIds = Array.isArray(props.value)
      ? props.value.map((v) => (v && typeof v === 'object' ? (v[props.keyField] ?? v.id) : v))
      : []

    const exists = currentIds.includes(itemId)
    const next = exists ? currentIds.filter((id) => id !== itemId) : [...currentIds, itemId]

    emit('update:modelValue', next)
  } else {
    // Single selection with toggle behavior
    const singleStartTime = performance.now()
    const currentValue = props.value
    const itemId = data[props.keyField]

    const emitStartTime = performance.now()
    if (
      currentValue &&
      ((typeof currentValue === 'object' && currentValue[props.keyField] === itemId) ||
        (typeof currentValue !== 'object' && currentValue === itemId))
    ) {
      // Item is already selected - deselect it (emit null)
      selectedItem.value = null
      currentNodeKey.value = null
      // emit moved to handleSelectedKeysUpdate
    } else {
      // Item is not selected - select it
      selectedItem.value = data
      currentNodeKey.value = data[props.keyField]
      // emit moved to handleSelectedKeysUpdate
    }
    const emitEndTime = performance.now()
  }

  const endTime = performance.now()
}

// Removed handleCheck since we're not using checkboxes

const handleCurrentChange = (data, node) => {
  selectedItem.value = data
  currentNodeKey.value = data?.[props.keyField]
}

const handleNodeExpand = (data, node) => {
  const startTime = performance.now()
  const key = data[props.keyField]
  if (!expandedKeys.value.includes(key)) {
    expandedKeys.value.push(key) // Direct push instead of spread operator
  }
  const endTime = performance.now()
}

const handleNodeCollapse = (data, node) => {
  const startTime = performance.now()
  const key = data[props.keyField]
  const index = expandedKeys.value.indexOf(key)
  if (index > -1) {
    expandedKeys.value.splice(index, 1) // Direct splice instead of creating new array
  }
  const endTime = performance.now()
}

// Helper function to find item by key
const findItemByKey = (items, targetKey) => {
  for (const item of items) {
    const key = String(item[props.keyField] || item.id || item.value)
    if (key === targetKey) {
      return item
    }
    if (item.children && item.children.length > 0) {
      const found = findItemByKey(item.children, targetKey)
      if (found) {
        return found
      }
    }
  }
  return null
}

// VirtualTree event handlers
const handleExpandedKeysUpdate = (newExpandedKeys) => {
  expandedKeys.value = newExpandedKeys
}

const handleSelectedKeysUpdate = (newSelectedKeys) => {
  // Convert keys back to ids and emit update
  const ids = newSelectedKeys.map((k) => {
    const item = findItemByKey(treeData.value, k)
    return item ? (item[props.keyField] ?? item.id ?? k) : k
  })
  const v = props.multiple ? ids : ids[0]
  emit('update:modelValue', v)
}

const handleKeyDown = (event) => {
  // Handle ESC key to close dropdown
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    // Emit escape event to parent to close dropdown
    emit('escape')
    return
  }

  // Let VirtualTree handle all other keyboard navigation
  // The VirtualTree component now has comprehensive keyboard support
}

// Public methods for API compatibility
const loadData = (data) => {
  const startTime = performance.now()

  const endTime = performance.now()
}

const selectInitialValue = () => {
  if (props.value && typeof props.value === 'object') {
    currentNodeKey.value = props.value[props.keyField]
  }
}

// Watchers
watch(
  () => props.data,
  (newData) => {
    const startTime = performance.now()

    if (newData && props.immediateLoadData) {
      loadData(newData)
    }

    const endTime = performance.now()
  },
  { immediate: true }
)

watch(
  () => props.searchTerm,
  (newTerm) => {
    // VirtualTree handles search filtering internally via searchTerm prop
    // No need to call filter method - just let reactivity handle it
  }
)

watch(
  () => props.openIds,
  (newIds) => {
    if (newIds && newIds.length) {
      expandedKeys.value = [...newIds]
    }
  }
)

watch(
  () => props.value,
  (newValue) => {
    if (newValue && typeof newValue === 'object') {
      currentNodeKey.value = newValue[props.keyField]
    }
  },
  { immediate: true }
)

// Focus method for accessibility
const focus = () => {
  nextTick(() => {
    if (treeRef.value && treeRef.value.focus) {
      // VirtualTree has its own focus method
      treeRef.value.focus()
    }
  })
}

// Move focus method for dual-mode navigation
const moveFocus = (direction) => {
  if (treeRef.value && treeRef.value.moveFocus) {
    treeRef.value.moveFocus(direction)
  }
}

// Get focused item method
const getFocusedItem = () => {
  if (treeRef.value && treeRef.value.getFocusedItem) {
    return treeRef.value.getFocusedItem()
  }
  return null
}

// Handle left arrow (collapse/parent navigation)
const handleArrowLeft = () => {
  if (treeRef.value && treeRef.value.handleArrowLeft) {
    treeRef.value.handleArrowLeft()
  }
}

// Handle right arrow (expand/child navigation)
const handleArrowRight = () => {
  if (treeRef.value && treeRef.value.handleArrowRight) {
    treeRef.value.handleArrowRight()
  }
}

// Select the currently focused item
const selectFocusedItem = () => {
  if (treeRef.value && treeRef.value.selectFocusedItem) {
    treeRef.value.selectFocusedItem()
  }
}

// Toggle expand/collapse for focused item
const toggleFocusedItem = () => {
  if (treeRef.value && treeRef.value.toggleFocusedItem) {
    treeRef.value.toggleFocusedItem()
  }
}

// Lifecycle
onMounted(() => {
  selectInitialValue()
})

// Expose public API for template refs
defineExpose({
  loadData,
  selectInitialValue,
  tree: treeInstance,
  treeRef,
  focus, // Focus method
  moveFocus, // Dual-mode navigation
  getFocusedItem, // Get currently focused item
  selectFocusedItem, // Select the focused item
  toggleFocusedItem, // Toggle expand/collapse for focused item
  handleArrowLeft, // Left arrow navigation
  handleArrowRight, // Right arrow navigation
  // Expose all tree methods for compatibility
  ...treeInstance.value,
})
</script>

<style scoped>
.tree-container {
  outline: none;
}

.tree-container:focus-within {
  /* outline: 2px solid #3b82f6; */
  outline-offset: -2px;
  border-radius: 4px;
}

/* Ensure proper focus management */
.tree-container:focus {
  outline: none;
}
</style>
