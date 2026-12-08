<template>
  <div
    ref="containerRef"
    class="virtual-tree"
    :style="{ '--tree-height': 'auto', '--tree-max-height': `${height}px` }"
    @keydown="handleKeyDown"
    tabindex="0"
    role="tree"
    :aria-label="'Tree with ' + flattenedItemsRef.length + ' items'"
  >
    <FlotoScrollView
      ref="scrollerRef"
      class="scroller"
      :style="{
        '--scroller-height': 'auto',
        '--scroller-max-height': `${height}px`,
      }"
      @scroll="handleScroll"
    >
      <div class="tree-content relative" :style="{ '--content-height': `${totalHeight}px` }">
        <div
          v-for="item in visibleItems"
          :key="item.key"
          class="tree-node absolute w-full"
          :class="{
            'tree-node--selected': isSelected(item),
            'tree-node--expanded': isExpanded(item),
            'tree-node--leaf': isLeaf(item),
            'tree-node--focused': isFocused(item),
            'tree-node--disabled': isDisabled(item),
          }"
          :style="{
            '--padding-left': `${item.level * 20}px`,
            '--top-position': `${item.absoluteIndex * itemHeight}px`,
          }"
          @click="handleNodeClick(item)"
          tabindex="-1"
          role="treeitem"
          :aria-expanded="hasChildren(item) ? isExpanded(item) : undefined"
          :aria-selected="isSelected(item)"
          :aria-level="item.level + 1"
        >
          <!-- Expand/Collapse Icon -->
          <span
            v-if="hasChildren(item)"
            class="tree-node__expand-icon mx-2"
            @click.stop="toggleExpand(item)"
          >
            <slot name="expand-icon" :is-expanded="isExpanded(item)" :node="item">
              <MIcon
                name="chevron-right"
                size="lg"
                class="transition-transform"
                :class="{ 'rotate-90': isExpanded(item) }"
              />
            </slot>
          </span>
          <span v-else class="tree-node__expand-spacer"></span>

          <!-- Node Content -->
          <MTooltip placement="topLeft">
            <template #trigger>
              <div class="tree-node__content">
                <slot name="default" :data="item.data" :node="item">
                  <MarkedContent :content="getNodeLabel(item)" :highlight-term="searchTerm" />
                </slot>
              </div>
            </template>
            {{ getNodeLabel(item) }}
          </MTooltip>

          <!-- Selection Indicator -->
          <span v-if="isSelected(item)" class="tree-node__selected-indicator">
            <MIcon name="check" size="lg" />
          </span>
        </div>
      </div>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import MarkedContent from './MarkedContent.vue'

// Props
const props = defineProps({
  data: { type: Array, default: () => [] },
  height: { type: Number, default: 300 },
  itemHeight: { type: Number, default: 35 },
  keyField: { type: String, default: 'id' },
  labelField: { type: String, default: 'name' },
  childrenField: { type: String, default: 'children' },
  expandedKeys: { type: Array, default: () => [] },
  selectedKeys: { type: Array, default: () => [] },
  multiple: { type: Boolean, default: false },
  searchTerm: { type: String, default: '' },
  value: { type: [Object, Array], default: undefined }, // Selected value(s)
  autoExpandToSelection: { type: Boolean, default: true }, // Auto-expand to show selected items
  disabled: { type: Function, default: () => false }, // Function to determine if a node is disabled
})

// Emits
const emit = defineEmits([
  'node-click',
  'node-expand',
  'node-collapse',
  'update:expandedKeys',
  'update:selectedKeys',
])

// Refs
const scrollerRef = ref(null)
const containerRef = ref(null)
const focusedIndex = ref(0)

// Reactive state for expanded and selected nodes
const expandedKeysSet = ref(new Set(props.expandedKeys))
const selectedKeysSet = ref(new Set(props.selectedKeys))

// Search index for very large datasets (1M+ items)
const searchIndex = ref(new Map())
const isIndexBuilt = ref(false)

// Build search index for very large datasets
const buildSearchIndex = (data) => {
  const index = new Map()

  const indexNode = (node, path = []) => {
    const label = (node[props.labelField] || node.name || node.label || '').toLowerCase()
    const words = label.split(/\s+/)
    const currentPath = [...path, node]

    // Index each word
    words.forEach((word) => {
      if (word.length > 0) {
        if (!index.has(word)) {
          index.set(word, [])
        }
        index.get(word).push({ node, path: currentPath })
      }
    })

    // Index full label
    if (label.length > 0) {
      if (!index.has(label)) {
        index.set(label, [])
      }
      index.get(label).push({ node, path: currentPath })
    }

    // Recursively index children
    if (node[props.childrenField]?.length) {
      node[props.childrenField].forEach((child) => {
        indexNode(child, currentPath)
      })
    }
  }

  data.forEach((node) => indexNode(node))
  return index
}

// Auto-expand to selection when value changes
const autoExpandToSelectedValue = () => {
  if (!props.autoExpandToSelection || !props.value) {
    return
  }

  const startTime = performance.now()

  const selectedIds = Array.isArray(props.value)
    ? props.value.map((item) => String(item[props.keyField] || item.id || item))
    : [String(props.value[props.keyField] || props.value.id || props.value)]

  // Find all paths to selected nodes and expand them
  const pathsToExpand = new Set()

  const findPathsToNodes = (nodes, targetIds, currentPath = []) => {
    for (const node of nodes) {
      const nodeId = String(node[props.keyField])
      const newPath = [...currentPath, nodeId]

      // If this node is selected, expand all parents in the path
      if (targetIds.includes(nodeId)) {
        currentPath.forEach((parentId) => pathsToExpand.add(parentId))
      }

      // Recursively search children
      if (node[props.childrenField]?.length) {
        findPathsToNodes(node[props.childrenField], targetIds, newPath)
      }
    }
  }

  findPathsToNodes(props.data, selectedIds)

  // Update expanded keys to include paths to selected nodes
  const beforeCount = expandedKeysSet.value.size
  pathsToExpand.forEach((key) => expandedKeysSet.value.add(key))
  const afterCount = expandedKeysSet.value.size
}

// Auto-expand all paths that contain search matches
const autoExpandSearchResults = (searchResults, searchTerm) => {
  const lowerSearchTerm = searchTerm.toLowerCase()

  const expandPaths = (nodes, currentPath = []) => {
    nodes.forEach((node) => {
      const nodeKey = String(node[props.keyField])
      const nodePath = [...currentPath, nodeKey]
      const label = (node[props.labelField] || node.name || node.label || '').toLowerCase()

      // If this node matches the search, expand only its parent paths (not the node itself)
      if (label.includes(lowerSearchTerm)) {
        // Only expand parent paths, not the matching node itself
        const parentPath = nodePath.slice(0, -1) // Remove the matching node from the path
        parentPath.forEach((key) => expandedKeysSet.value.add(key))
      }

      // Recursively check children
      if (node[props.childrenField]?.length) {
        expandPaths(node[props.childrenField], nodePath)
      }
    })
  }

  expandPaths(searchResults)
}

// Filtered data using optimized search with auto-expand
const filteredData = computed(() => {
  if (!props.searchTerm) {
    return props.data
  }

  // Performance monitoring for large datasets
  const startTime = performance.now()
  const result = searchRecursive(props.searchTerm, props.data)

  // Auto-expand all paths that contain search matches
  autoExpandSearchResults(result, props.searchTerm)

  return result
})

// Pure incremental system - no computed overhead
const flattenedItemsRef = ref([])

// Initialize flattened items from data (like infinite-tree)
const initializeFlattenedItems = () => {
  const startTime = performance.now()
  const result = []

  const flatten = (nodes, level = 0, parent = null) => {
    if (!nodes?.length) return

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]
      const key = String(node[props.keyField])
      const item = {
        key,
        data: node,
        level,
        parent,
        hasChildren: Boolean(node[props.childrenField]?.length),
        matchesSearch: true,
        visible: true,
      }

      result.push(item)

      // Add children if expanded
      if (expandedKeysSet.value.has(key) && node[props.childrenField]?.length) {
        flatten(node[props.childrenField], level + 1, item)
      }
    }
  }

  flatten(filteredData.value)
  flattenedItemsRef.value = result
}

// Ultra-fast virtual scrolling like infinite-tree
const scrollTop = ref(0)
const containerHeight = computed(() => props.height)
const totalHeight = computed(() => flattenedItemsRef.value.length * props.itemHeight)

// Only render visible items (like Clusterize.js) with absolute positioning
const visibleItems = computed(() => {
  const items = flattenedItemsRef.value // Use incremental ref for faster updates
  if (items.length === 0) return []

  const startIndex = Math.floor(scrollTop.value / props.itemHeight)
  const endIndex = Math.min(
    startIndex + Math.ceil(containerHeight.value / props.itemHeight) + 10, // 10 buffer items
    items.length
  )

  const visibleSlice = items.slice(Math.max(0, startIndex - 5), endIndex)

  // Add absolute position index for each item
  return visibleSlice.map((item, index) => ({
    ...item,
    absoluteIndex: Math.max(0, startIndex - 5) + index,
  }))
})

// Handle scroll events
const handleScroll = (event) => {
  scrollTop.value = event.target.scrollTop
}

// Optimized search function with auto-expand and child visibility
const searchRecursive = (searchTerm, collection, level = 0) => {
  if (!searchTerm || !collection?.length) return collection

  const lowerSearchTerm = searchTerm.toLowerCase()
  const results = []

  // Use for loop instead of map/filter for better performance
  for (let i = 0; i < collection.length; i++) {
    const item = collection[i]

    // Check if current item matches (early check for performance)
    const label = (item[props.labelField] || item.name || item.label || '').toLowerCase()
    const itemMatches = label.includes(lowerSearchTerm)

    // Recursively search children
    let children = null
    let hasMatchingChildren = false

    if (item[props.childrenField]?.length) {
      children = searchRecursive(searchTerm, item[props.childrenField], level + 1)
      hasMatchingChildren = children && children.length > 0
    }

    // Include item if it matches OR has matching children
    if (itemMatches || hasMatchingChildren) {
      const nodeKey = String(item[props.keyField])
      const resultItem = {
        ...item,
        // Don't set expanded property - let flattening process handle it via expandedKeysSet
      }

      // Always use filtered children (only include children that match search or have matching descendants)
      if (children && children.length > 0) {
        resultItem[props.childrenField] = children
      } else if (itemMatches && item[props.childrenField]?.length) {
        // If this item matches but has no matching children, keep original children
        // but they won't be shown unless user manually expands
        resultItem[props.childrenField] = item[props.childrenField]
      }

      results.push(resultItem)
    }
  }

  return results
}

// Methods
const getNodeLabel = (item) => {
  return item.data[props.labelField] || item.data.name || item.data.label || 'Unnamed'
}

const hasChildren = (item) => {
  return Boolean(item.data[props.childrenField]?.length)
}

const isExpanded = (item) => {
  return expandedKeysSet.value.has(item.key)
}

const isSelected = (item) => {
  return (
    selectedKeysSet.value.has(item.key) ||
    String(item.key) === String(props.value?.id || props.value)
  )
}

const isLeaf = (item) => {
  return !hasChildren(item)
}

const isDisabled = (item) => {
  return props.disabled(item.data)
}

const isFocused = (item) => {
  const index = flattenedItemsRef.value.findIndex((i) => i.key === item.key)
  return index === focusedIndex.value
}

// Watch for data changes and reinitialize
watch(
  [() => props.data, () => props.searchTerm],
  () => {
    initializeFlattenedItems()
  },
  { immediate: true }
)

// Watch for expanded keys changes and re-flatten
watch(
  expandedKeysSet,
  () => {
    initializeFlattenedItems()
  },
  { deep: true }
)

// Ultra-fast incremental expand (optimized for 200k items)
const expandNodeIncremental = (item) => {
  const items = flattenedItemsRef.value
  let nodeIndex = -1

  // Fast index lookup
  for (let i = 0; i < items.length; i++) {
    if (items[i].key === item.key) {
      nodeIndex = i
      break
    }
  }

  if (nodeIndex < 0) return

  // Pre-allocate array for better performance
  const childNodes = []
  const children = item.data[props.childrenField]

  if (children?.length) {
    // Direct loop for maximum speed
    for (let i = 0; i < children.length; i++) {
      const node = children[i]
      const key = String(node[props.keyField])

      childNodes.push({
        key,
        data: node,
        level: item.level + 1,
        parent: item,
        hasChildren: Boolean(node[props.childrenField]?.length),
        matchesSearch: true,
        visible: true,
      })
    }

    // Single splice operation for maximum performance
    items.splice(nodeIndex + 1, 0, ...childNodes)
  }
}

// Ultra-fast incremental collapse (optimized for 200k items)
const collapseNodeIncremental = (item) => {
  const items = flattenedItemsRef.value
  let nodeIndex = -1

  // Fast index lookup
  for (let i = 0; i < items.length; i++) {
    if (items[i].key === item.key) {
      nodeIndex = i
      break
    }
  }

  if (nodeIndex < 0) return

  // Fast count of child nodes to remove
  let deleteCount = 0
  const parentLevel = item.level

  for (let i = nodeIndex + 1; i < items.length; i++) {
    if (items[i].level <= parentLevel) break
    deleteCount++
  }

  // Single splice operation for maximum performance
  if (deleteCount > 0) {
    items.splice(nodeIndex + 1, deleteCount)
  }
}

// Incremental expand/collapse like infinite-tree (much faster)
const toggleExpand = (item) => {
  const key = item.key
  const startTime = performance.now()

  if (isExpanded(item)) {
    // Collapse - remove child nodes incrementally
    collapseNodeIncremental(item)
    expandedKeysSet.value.delete(key)
    emit('node-collapse', item.data, item)
  } else {
    // Expand - add child nodes incrementally
    expandNodeIncremental(item)
    expandedKeysSet.value.add(key)
    emit('node-expand', item.data, item)
  }

  // Emit updated expanded keys array
  emit('update:expandedKeys', Array.from(expandedKeysSet.value))
}

// Optimized selection (batched updates)
const handleNodeClick = (item) => {
  // Check if the node is disabled
  if (isDisabled(item)) {
    return
  }

  const startTime = performance.now()

  const key = item.key

  if (props.multiple) {
    // Toggle selection in multiple mode
    if (isSelected(item)) {
      selectedKeysSet.value.delete(key)
    } else {
      selectedKeysSet.value.add(key)
    }
  } else {
    // Single selection - batch the clear and add operations
    selectedKeysSet.value.clear()
    selectedKeysSet.value.add(key)
  }

  // Emit updated selected keys array
  const emitStartTime = performance.now()
  emit('update:selectedKeys', Array.from(selectedKeysSet.value))
  emit('node-click', item.data, item)
}

const moveFocus = (direction) => {
  const maxIndex = flattenedItemsRef.value.length - 1
  const oldIndex = focusedIndex.value

  if (direction === 'down') {
    focusedIndex.value = Math.min(focusedIndex.value + 1, maxIndex)
  } else if (direction === 'up') {
    focusedIndex.value = Math.max(focusedIndex.value - 1, 0)
  }

  // Scroll to focused item within the tree container only
  nextTick(() => {
    const focusedElement = scrollerRef.value?.querySelector('.tree-node--focused')
    if (focusedElement && scrollerRef.value) {
      // Calculate if element is visible within the scroller
      const scrollerRect = scrollerRef.value.getBoundingClientRect()
      const elementRect = focusedElement.getBoundingClientRect()

      // Only scroll if element is outside the visible area
      if (elementRect.top < scrollerRect.top || elementRect.bottom > scrollerRect.bottom) {
        const scrollTop = focusedElement.offsetTop - scrollerRef.value.offsetTop
        const scrollCenter =
          scrollTop - scrollerRef.value.clientHeight / 2 + focusedElement.clientHeight / 2
        scrollerRef.value.scrollTop = Math.max(0, scrollCenter)
      }
    }
  })
}

// Handle left arrow key (collapse or move to parent)
const handleArrowLeft = () => {
  const focusedItem = flattenedItemsRef.value[focusedIndex.value]
  if (!focusedItem) return

  const key = String(focusedItem[props.keyField])

  // If item is expanded, collapse it
  if (expandedKeysSet.value.has(key)) {
    expandedKeysSet.value.delete(key)
    emit('update:expandedKeys', Array.from(expandedKeysSet.value))
  } else {
    // Move to parent item
    const parentItem = flattenedItemsRef.value.find(
      (item) => String(item[props.keyField]) === String(focusedItem.parentId)
    )
    if (parentItem) {
      const parentIndex = flattenedItemsRef.value.findIndex(
        (item) => String(item[props.keyField]) === String(parentItem[props.keyField])
      )
      if (parentIndex >= 0) {
        focusedIndex.value = parentIndex
      }
    }
  }

  // Scroll to focused item within the tree container only
  nextTick(() => {
    const focusedElement = scrollerRef.value?.querySelector('.tree-node--focused')
    if (focusedElement && scrollerRef.value) {
      // Calculate if element is visible within the scroller
      const scrollerRect = scrollerRef.value.getBoundingClientRect()
      const elementRect = focusedElement.getBoundingClientRect()

      // Only scroll if element is outside the visible area
      if (elementRect.top < scrollerRect.top || elementRect.bottom > scrollerRect.bottom) {
        const scrollTop = focusedElement.offsetTop - scrollerRef.value.offsetTop
        const scrollCenter =
          scrollTop - scrollerRef.value.clientHeight / 2 + focusedElement.clientHeight / 2
        scrollerRef.value.scrollTop = Math.max(0, scrollCenter)
      }
    }
  })
}

// Handle right arrow key (expand or move to first child)
const handleArrowRight = () => {
  const focusedItem = flattenedItemsRef.value[focusedIndex.value]
  if (!focusedItem) return

  const key = String(focusedItem[props.keyField])

  // If item has children and is not expanded, expand it
  if (hasChildren(focusedItem) && !expandedKeysSet.value.has(key)) {
    expandedKeysSet.value.add(key)
    emit('update:expandedKeys', Array.from(expandedKeysSet.value))
  } else if (expandedKeysSet.value.has(key)) {
    // Move to first child
    const currentIndex = focusedIndex.value
    if (currentIndex + 1 < flattenedItemsRef.value.length) {
      const nextItem = flattenedItemsRef.value[currentIndex + 1]
      if (nextItem.level > focusedItem.level) {
        focusedIndex.value = currentIndex + 1
      }
    }
  }

  // Scroll to focused item within the tree container only
  nextTick(() => {
    const focusedElement = scrollerRef.value?.querySelector('.tree-node--focused')
    if (focusedElement && scrollerRef.value) {
      // Calculate if element is visible within the scroller
      const scrollerRect = scrollerRef.value.getBoundingClientRect()
      const elementRect = focusedElement.getBoundingClientRect()

      // Only scroll if element is outside the visible area
      if (elementRect.top < scrollerRect.top || elementRect.bottom > scrollerRect.bottom) {
        const scrollTop = focusedElement.offsetTop - scrollerRef.value.offsetTop
        const scrollCenter =
          scrollTop - scrollerRef.value.clientHeight / 2 + focusedElement.clientHeight / 2
        scrollerRef.value.scrollTop = Math.max(0, scrollCenter)
      }
    }
  })
}

const handleKeyDown = (event) => {
  // Only handle events when this tree has focus
  if (document.activeElement !== containerRef.value) {
    return
  }

  const focusedItem = flattenedItemsRef.value[focusedIndex.value]

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      event.stopPropagation()
      moveFocus('down')
      break

    case 'ArrowUp':
      event.preventDefault()
      event.stopPropagation()
      moveFocus('up')
      break

    case 'ArrowRight':
      event.preventDefault()
      if (focusedItem && hasChildren(focusedItem) && !isExpanded(focusedItem)) {
        toggleExpand(focusedItem)
      } else {
        moveFocus('down')
      }
      break

    case 'ArrowLeft':
      event.preventDefault()
      if (focusedItem && hasChildren(focusedItem) && isExpanded(focusedItem)) {
        toggleExpand(focusedItem)
      } else if (focusedItem && focusedItem.level > 0) {
        // Move to parent
        const parentLevel = focusedItem.level - 1
        for (let i = focusedIndex.value - 1; i >= 0; i--) {
          if (flattenedItemsRef.value[i].level === parentLevel) {
            focusedIndex.value = i
            break
          }
        }
      }
      break

    case 'Enter':
    case ' ':
      event.preventDefault()
      event.stopPropagation()
      if (focusedItem) {
        handleNodeClick(focusedItem)
      }
      break

    case 'Home':
      event.preventDefault()
      focusedIndex.value = 0
      break

    case 'End':
      event.preventDefault()
      focusedIndex.value = flattenedItemsRef.value.length - 1
      break
  }
}

// Watchers to sync props with reactive state
watch(
  () => props.expandedKeys,
  (newKeys) => {
    expandedKeysSet.value = new Set(newKeys)
  },
  { immediate: true }
)

watch(
  () => props.selectedKeys,
  (newKeys) => {
    selectedKeysSet.value = new Set(newKeys)
  },
  { immediate: true }
)

// Watch for value changes to auto-expand to selection
watch(
  () => props.value,
  () => {
    autoExpandToSelectedValue()
  },
  { immediate: true, deep: true }
)

// Watch for data changes to auto-expand to selection (when dropdown reopens)
watch(
  () => props.data,
  () => {
    // Auto-expand to selection when data loads (dropdown opens)
    nextTick(() => {
      autoExpandToSelectedValue()
    })
  },
  { immediate: true }
)

// Focus method for accessibility
const focus = () => {
  // Find the first selected item and focus on it
  if (props.value && flattenedItemsRef.value.length > 0) {
    const selectedIds = Array.isArray(props.value)
      ? props.value.map((item) => String(item[props.keyField] || item.id || item))
      : [String(props.value[props.keyField] || props.value.id || props.value)]

    // Find the index of the first selected item
    const selectedIndex = flattenedItemsRef.value.findIndex((item) =>
      selectedIds.includes(item.key)
    )

    if (selectedIndex >= 0) {
      focusedIndex.value = selectedIndex
    } else {
      focusedIndex.value = 0
    }
  } else {
    focusedIndex.value = 0
  }

  nextTick(() => {
    if (containerRef.value) {
      containerRef.value.focus({ preventScroll: true })
    }
  })
}

// Auto-focus on selected item when data changes
const autoFocusOnSelected = () => {
  if (props.value && flattenedItemsRef.value.length > 0) {
    const selectedIds = Array.isArray(props.value)
      ? props.value.map((item) => String(item[props.keyField] || item.id || item))
      : [String(props.value[props.keyField] || props.value.id || props.value)]

    // Find the index of the first selected item
    const selectedIndex = flattenedItemsRef.value.findIndex((item) =>
      selectedIds.includes(item.key)
    )

    if (selectedIndex >= 0) {
      focusedIndex.value = selectedIndex
    }
  }
}

// Watch for changes in flattened items to focus on selected item
watch(flattenedItemsRef, (newItems) => {
  if (focusedIndex.value >= newItems.length) {
    focusedIndex.value = Math.max(0, newItems.length - 1)
  }

  // Auto-focus on selected item when items change
  nextTick(() => {
    autoFocusOnSelected()
  })
})

// Select the currently focused item (for Enter key)
const selectFocusedItem = () => {
  const focusedItem = flattenedItemsRef.value[focusedIndex.value]
  if (focusedItem) {
    handleNodeClick(focusedItem)
  }
}

// Toggle expand/collapse for focused item (for Left/Right arrows)
const toggleFocusedItem = () => {
  const focusedItem = flattenedItemsRef.value[focusedIndex.value]
  if (focusedItem && hasChildren(focusedItem)) {
    toggleExpand(focusedItem)
  }
}

// Expose methods
defineExpose({
  focus,
  moveFocus,
  getFocusedItem: () => flattenedItemsRef.value[focusedIndex.value],
  selectFocusedItem,
  toggleFocusedItem,
  handleArrowLeft,
  handleArrowRight,
})
</script>

<style scoped>
.virtual-tree {
  height: var(--tree-height);
  max-height: var(--tree-max-height);
  border-radius: 4px;
  overflow: hidden;
}

.scroller {
  height: var(--scroller-height);
  max-height: var(--scroller-max-height);
}

.tree-content {
  height: var(--content-height);
}

.tree-node {
  color: var(--page-text-color);
  display: flex;
  align-items: center;
  padding: 0px 8px;
  padding-left: var(--padding-left);
  top: var(--top-position);
  height: var(--item-height);
  cursor: pointer;
  outline: none;
  height: 32px;
}

.tree-node:hover {
  border-radius: 4px;
  background-color: var(--dropdown-hover-bg);
}

.tree-node--focused {
  border-radius: 4px;
  background-color: var(--dropdown-hover-bg);
}
.tree-node--selected {
  border-radius: 4px;
  background-color: var(--dropdown-hover-bg);
}
.tree-node--disabled {
  opacity: 0.5;
  cursor: not-allowed !important;
}

.tree-node--disabled:hover {
  background-color: transparent !important;
}

.tree-node--leaf {
  opacity: 0.9;
}

.tree-node__expand-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin-right: 4px;
  cursor: pointer;
  border-radius: 2px;
}

.tree-node__expand-spacer {
  width: 20px;
}

.tree-node__content {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
