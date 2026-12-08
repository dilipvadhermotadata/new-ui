<template>
  <TreeNode
    :node="node"
    :selected="node.state.selected || node.isActive"
    :tree="tree"
    v-bind="$attrs"
  >
    <TreeNodeToggler :state="toggleState" @click.stop="handleToggleNode" />
    <slot />
  </TreeNode>
</template>

<script setup>
import { computed } from 'vue'
import TreeNode from './TreeNode.vue'
import TreeNodeToggler from './TreeNodeToggler.vue'

defineOptions({
  name: 'TreeNodeWrapper',
})

// Props
const props = defineProps({
  node: {
    type: Object,
    required: true,
  },
  tree: {
    type: Object,
    required: true,
  },
  state: {
    type: Object,
    default: () => ({}),
  },
})

// Emits
const emit = defineEmits(['toggle'])

// Computed
const toggleState = computed(() => {
  const node = props.node
  const hasChildren = node.hasChildren?.() || (node.children && node.children.length > 0)
  let toggleState

  if ((!hasChildren && node.loadOnDemand) || (hasChildren && !node.state.open)) {
    toggleState = 'closed'
  }
  if (hasChildren && node.state.open) {
    toggleState = 'opened'
  }
  return toggleState
})

// Methods
const handleToggleNode = () => {
  const nextOpen = toggleState.value === 'closed'
  emit('toggle', { node: props.node, open: nextOpen })
}
</script>
