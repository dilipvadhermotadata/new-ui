<template>
  <div
    class="flex flex-1 flex-col min-h-0 overflow-auto hierarchy-explorer tree-node"
    @keydown="handleKeyDown"
  >
    <RecycleScroller
      :key="scrollerKey"
      ref="virtualListRef"
      class="flex-1 recycle-scroller tree-node"
      :items="nodes"
      :item-size="rowHeight"
      :buffer="500"
      @visible="selectInitialValue"
    >
      <template #default="{ item }">
        <div
          tabindex="0"
          role="treeitem"
          :style="{ height: `${rowHeight}px`, padding: '0.125rem 0' }"
          class="flex flex-1 min-w-0 tree-node"
        >
          <TreeNodeWrapper
            :key="item[keyField]"
            :node="item"
            :tree="tree"
            :state="item.state"
            :with-bg="withBg"
            :highlight-term="searchTerm"
            :selected-nodes-id="value ? (Array.isArray(value) ? value : [value.id]) : []"
            :focused-node="selectedItem"
            :only-leaf-node-selectable="onlyLeafNodeSelectable"
            @click="() => handleChange(item, tree)"
            @toggle="onToggle"
          >
            <slot
              :item="item"
              :tree="tree"
              :toggle="(n) => onToggle({ node: n || item, open: !(n || item).state?.open })"
              :can-add="item.state.depth + 1 < maxLevel"
            >
              {{ item.name }}
            </slot>
          </TreeNodeWrapper>
        </div>
      </template>
    </RecycleScroller>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { RecycleScroller } from 'vue-virtual-scroller'
import 'vue-virtual-scroller/dist/vue-virtual-scroller.css'
import debounce from 'lodash/debounce'
import isEqual from 'lodash/isEqual'
import uniqBy from 'lodash/uniqBy'
import TreeNodeWrapper from './TreeNodeWrapper.vue'

// Props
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
  value: {
    type: [Object, Array],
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
})

// Emits
const emit = defineEmits(['change', 'update:value'])

// Refs
const virtualListRef = ref(null)
const nodes = ref([])
const selectedNodesId = ref([])
const selectedItem = ref(null)
const scrollerKey = ref(1)
// Full, unfiltered snapshot of the tree taken when a search starts (search
// replaces tree.nodes with the filtered subset). IMPORTANT: any tree-mutation
// method (appendChildNode/removeNode/updateNode) MUST mirror its change into
// this backup while it exists, otherwise clearing the search restores stale or
// truncated data and categories disappear until reload. — TFS-40301
const unFilteredNodes = ref(null)

// Tree state
const tree = ref(null)

// Computed
const menuClass = computed(() => 'ant-dropdown-menu')
const menuItemClass = computed(() => 'ant-dropdown-menu-item')
const menuItemDisabledClass = computed(() => 'ant-dropdown-menu-item-disabled')
const menuItemSelectedClass = computed(() => 'ant-dropdown-menu-item-selected')

// Methods
const removeDisabledNode = () => {
  if (!props.hiddenOptionsKeys.length) {
    return props.data
  }

  const filterNodes = (nodes) => {
    return nodes.filter((node) => {
      if (props.hiddenOptionsKeys.includes(node[props.keyField])) {
        return false
      }
      if (node.children && node.children.length) {
        node.children = filterNodes(node.children)
      }
      return true
    })
  }

  return filterNodes(props.data)
}

const filterRaw = () => {
  if (!props.searchTerm || !tree.value) return

  const searchFields = props.nodeFields
  const term = props.searchTerm.toLowerCase()

  const matchesNode = (node) => {
    if (props.filterFn) {
      return props.filterFn(node, props.searchTerm)
    }
    return searchFields.some(
      (field) => node[field] && String(node[field]).toLowerCase().includes(term)
    )
  }

  // Save unfiltered state before first filter so dynamically added items are preserved
  if (!unFilteredNodes.value) {
    unFilteredNodes.value = JSON.parse(JSON.stringify(tree.value.nodes))
  }

  // Deep clone from unfiltered backup (includes dynamically added items)
  const clonedData = JSON.parse(JSON.stringify(unFilteredNodes.value))

  // Keep node if it matches (+ all descendants) or if any descendant matches (ancestor)
  const filterNode = (node) => {
    if (matchesNode(node)) {
      return true // includeDescendants: keep all children as-is
    }
    if (node.children && node.children.length) {
      node.children = node.children.filter(filterNode)
      return node.children.length > 0 // includeAncestors: keep as parent of match
    }
    return false
  }

  const filteredData = clonedData.filter(filterNode)
  tree.value.loadData(filteredData)

  // Open ALL nodes so hierarchy expands to show matching children
  const openAll = (nodes) => {
    nodes.forEach((node) => {
      node.state.open = true
      if (node.children && node.children.length) {
        openAll(node.children)
      }
    })
  }
  openAll(tree.value.nodes)

  updateNodes()
  scrollerKey.value++
}

const filter = debounce(filterRaw, 450)

const closeAllNodes = (treeInstance) => {
  if (!treeInstance) return

  const closeNode = (node) => {
    if (node.state.open) {
      treeInstance.closeNode(node)
    }
    if (node.children) {
      node.children.forEach(closeNode)
    }
  }

  treeInstance.nodes.forEach(closeNode)
}

const openNodesAndSetSelected = (selectedValue) => {
  if (!tree.value) return

  const findAndOpenNode = (nodes, targetId) => {
    for (const node of nodes) {
      if (node[props.keyField] === targetId) {
        tree.value.openNode(node)
        return true
      }
      if (node.children && findAndOpenNode(node.children, targetId)) {
        tree.value.openNode(node)
        return true
      }
    }
    return false
  }

  const targetId = selectedValue[props.keyField] || selectedValue
  findAndOpenNode(tree.value.nodes, targetId)
}

const handleChange = (item, treeInstance) => {
  if (props.onlyLeafNodeSelectable && item.children && item.children.length) {
    return
  }

  if (item.disabled) {
    return
  }

  if (props.multiple) {
    const currentValue = props.value || []
    const itemId = item[props.keyField]
    const index = currentValue.findIndex((v) => v[props.keyField] === itemId)

    let newValue
    if (index >= 0) {
      newValue = currentValue.filter((_, i) => i !== index)
    } else {
      newValue = [...currentValue, item]
    }

    emit('change', newValue)
    emit('update:value', newValue)
  } else {
    emit('change', item)
    emit('update:value', item)
  }

  selectedItem.value = item
}

const handleKeyDown = (event) => {
  // Handle keyboard navigation
  const currentIndex = nodes.value.findIndex(
    (node) => node[props.keyField] === selectedItem.value?.[props.keyField]
  )

  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      if (currentIndex < nodes.value.length - 1) {
        selectedItem.value = nodes.value[currentIndex + 1]
      }
      break
    case 'ArrowUp':
      event.preventDefault()
      if (currentIndex > 0) {
        selectedItem.value = nodes.value[currentIndex - 1]
      }
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      if (selectedItem.value) {
        handleChange(selectedItem.value, tree.value)
      }
      break
  }
}

const selectInitialValue = () => {
  if (!props.value || !tree.value) return

  if (props.multiple && Array.isArray(props.value)) {
    props.value.forEach((v) => openNodesAndSetSelected(v))
  } else if (!props.multiple && props.value) {
    openNodesAndSetSelected(props.value)
  }
}

const updateNodes = () => {
  if (!tree.value) return

  const allNodes = []
  const collectNodes = (nodes, depth = 0) => {
    nodes.forEach((node) => {
      node.state = {
        ...node.state,
        depth,
        selected:
          props.value &&
          (props.multiple
            ? props.value.some((v) => v[props.keyField] === node[props.keyField])
            : props.value[props.keyField] === node[props.keyField]),
      }
      allNodes.push(node)

      if (node.state.open && node.children) {
        collectNodes(node.children, depth + 1)
      }
    })
  }

  collectNodes(tree.value.nodes)
  nodes.value = allNodes
}

const onToggle = ({ node, open }) => {
  if (!tree.value) return
  if (open) {
    tree.value.openNode(node)
  } else {
    tree.value.closeNode(node)
  }
  updateNodes()
}

// Simple tree implementation for Vue 3
class SimpleTree {
  constructor(options = {}) {
    this.nodes = []
    this.options = options
  }

  loadData(data) {
    this.nodes = this.processNodes(data)
  }

  processNodes(nodes, parent = null) {
    return nodes.map((node) => {
      const parentDepth =
        parent && parent.state && typeof parent.state.depth === 'number' ? parent.state.depth : -1
      const processed = {
        ...node,
        state: {
          ...(node.state || {}),
          open: node.state?.open ?? false,
          selected: node.state?.selected ?? false,
          depth: parentDepth + 1,
        },
        children: [],
      }
      processed.children = node.children ? this.processNodes(node.children, processed) : []
      processed.hasChildren = () => processed.children && processed.children.length > 0
      return processed
    })
  }

  openNode(node) {
    node.state.open = true
  }

  closeNode(node) {
    node.state.open = false
  }

  getNodeById(id) {
    const findNode = (nodes) => {
      for (const node of nodes) {
        if (node.id === id) return node
        if (node.children) {
          const found = findNode(node.children)
          if (found) return found
        }
      }
      return null
    }
    return findNode(this.nodes)
  }

  unfilter() {
    this.loadData(props.data)
  }
}

// Watchers
watch(
  () => props.data,
  (newValue) => {
    if (tree.value && props.immediateLoadData) {
      tree.value.loadData(newValue)
      unFilteredNodes.value = null
      updateNodes()
    }
  },
  { deep: true }
)

watch(
  () => props.searchTerm,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      if (newValue) {
        filter()
      } else {
        // Restore from backup (preserves dynamically added items) or fall back to props.data
        if (unFilteredNodes.value) {
          tree.value?.loadData(unFilteredNodes.value)
          unFilteredNodes.value = null
        } else {
          tree.value?.unfilter()
        }
        setTimeout(() => {
          closeAllNodes(tree.value)
          updateNodes()
          scrollerKey.value++
        }, 200)
        window.dispatchEvent(new Event('resize'))
      }
    }
  }
)

watch(
  () => props.openIds,
  (newValue, oldValue) => {
    if (newValue !== oldValue && tree.value) {
      if (props.openIds.length) {
        props.openIds.forEach((id) => {
          const node = tree.value.getNodeById(id)
          if (node) {
            tree.value.openNode(node)
          }
        })
        updateNodes()
      }
    }
  }
)

watch(
  () => props.value,
  (newValue, oldValue) => {
    if (props.multiple && !isEqual(newValue, oldValue)) {
      if (newValue && newValue.length) {
        newValue.forEach((v) => {
          openNodesAndSetSelected(v)
        })
        updateNodes()
      }
    }
  },
  { deep: true }
)

// Lifecycle
onMounted(() => {
  // Initialize tree
  tree.value = new SimpleTree({ data: props.data })
  tree.value.nodes = removeDisabledNode()

  // Open initial nodes
  if (props.openIds.length) {
    props.openIds.forEach((id) => {
      const node = tree.value.getNodeById(id)
      if (node) {
        tree.value.openNode(node)
      }
    })
  }

  // Set initial value
  if (props.value) {
    if (props.multiple && Array.isArray(props.value)) {
      props.value.forEach((v) => openNodesAndSetSelected(v))
    } else if (!props.multiple) {
      openNodesAndSetSelected(props.value)
    }
  }

  updateNodes()

  // Select initial value after mount
  nextTick(() => {
    selectInitialValue()
  })
})

// Expose methods for parent components
defineExpose({
  loadData: (data) => {
    tree.value?.loadData(data)
    updateNodes()
  },
  openNode: (node) => {
    tree.value?.openNode(node)
    updateNodes()
  },
  closeNode: (node) => {
    tree.value?.closeNode(node)
    updateNodes()
  },
  getNodeById: (id) => tree.value?.getNodeById(id),
  updateNodes,
  removeAllNodes: () => {
    nodes.value = []
    unFilteredNodes.value = null
  },
  addRootNodes: (newNodes) => {
    tree.value?.loadData(newNodes)
    unFilteredNodes.value = null
    updateNodes()
  },
  appendChildNode: (node, parentNode = null) => {
    if (parentNode) {
      if (!parentNode.children) parentNode.children = []
      // Process the child node with correct state
      const processedChild = {
        ...node,
        state: {
          open: false,
          selected: false,
          depth: (parentNode.state?.depth || 0) + 1,
        },
        children: node.children || [],
        hasChildren: () => node.children && node.children.length > 0,
      }
      parentNode.children.push(processedChild)
      // Set parent to open state so children are visible
      parentNode.state.open = true
    } else {
      // Process root node
      const processedNode = {
        ...node,
        state: {
          open: false,
          selected: false,
          depth: 0,
        },
        children: node.children || [],
        hasChildren: () => node.children && node.children.length > 0,
      }
      tree.value?.nodes.push(processedNode)
    }
    // Mirror the addition into the unfiltered backup so it survives clearing the
    // search. Nulling it (old behaviour) dropped the new item / sibling roots. TFS-40301
    if (unFilteredNodes.value) {
      const backupChild = {
        ...node,
        state: { open: false, selected: false },
        children: node.children || [],
      }
      if (parentNode) {
        const findInBackup = (nodes) => {
          for (const n of nodes) {
            if (n[props.keyField] === parentNode[props.keyField]) return n
            const found = n.children && findInBackup(n.children)
            if (found) return found
          }
          return null
        }
        const backupParent = findInBackup(unFilteredNodes.value)
        if (backupParent) {
          if (!backupParent.children) backupParent.children = []
          backupParent.children.push(backupChild)
          backupParent.state = { ...backupParent.state, open: true }
        }
      } else {
        unFilteredNodes.value.push(backupChild)
      }
    }
    updateNodes()
  },
  removeNode: (nodeId) => {
    const removeFromArray = (nodes) => {
      const index = nodes.findIndex((n) => n[props.keyField] === nodeId)
      if (index >= 0) {
        nodes.splice(index, 1)
        return true
      }
      for (const node of nodes) {
        if (node.children && removeFromArray(node.children)) {
          return true
        }
      }
      return false
    }

    removeFromArray(tree.value?.nodes || [])
    // Mirror the delete into the unfiltered backup so it stays correct when the
    // search is cleared. Nulling it (old behaviour) lost sibling categories. TFS-40301
    if (unFilteredNodes.value) removeFromArray(unFilteredNodes.value)
    updateNodes()
  },
  updateNode: (nodeId, updatedNode) => {
    const updateInArray = (nodes) => {
      const index = nodes.findIndex((n) => n[props.keyField] === nodeId)
      if (index >= 0) {
        // Only update nodeFields to preserve children, state, and hasChildren
        // (matches Vue 2 behavior that uses nodeFields for selective update)
        if (props.nodeFields.length) {
          props.nodeFields.forEach((field) => {
            nodes[index][field] = updatedNode[field]
          })
        }
        return true
      }
      for (const node of nodes) {
        if (node.children && updateInArray(node.children)) {
          return true
        }
      }
      return false
    }

    updateInArray(tree.value?.nodes || [])
    // Mirror the edit into the unfiltered backup so it survives clearing the search. TFS-40301
    if (unFilteredNodes.value) updateInArray(unFilteredNodes.value)
    updateNodes()
  },
  replaceNodeChildren: (parentNode, children) => {
    if (parentNode) {
      parentNode.children = children
      updateNodes()
    }
  },
  getRootNodes: () => tree.value?.nodes || [],
})
</script>

<style scoped>
.hierarchy-explorer {
  font-family: inherit;
}

.tree-node {
  outline: none;
}

.recycle-scroller {
  height: 100%;
}
</style>
