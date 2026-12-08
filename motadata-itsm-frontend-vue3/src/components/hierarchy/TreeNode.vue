<template>
  <div
    class="flex flex-1 items-center h-full relative cursor-pointer min-w-0 tree-node-item"
    :style="style"
    :class="{
      'cursor-not-allowed':
        (onlyLeafNodeSelectable && (node.children || []).length) || node.disabled,
      active: selectedNodesId.indexOf(node.id) >= 0 || isNodeFocused,
    }"
    v-on="$attrs"
  >
    <MarkedContent
      ref="markedRef"
      :key="node.id"
      :text="highlightTerm || ''"
      class="flex flex-1 min-w-0 h-full"
    >
      <div
        :id="node.name"
        class="title-container flex flex-1 items-center min-w-0 h-full"
        :class="{ 'with-bg': withBg }"
      >
        <slot />
      </div>
    </MarkedContent>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import MarkedContent from '@/modules/admin/components/marked-content.vue'

defineOptions({
  name: 'TreeNode',
})

// Props
const props = defineProps({
  selected: {
    type: Boolean,
    default: false,
  },
  selectedNodesId: {
    type: Array,
    default: () => [],
  },
  node: {
    type: Object,
    required: true,
  },
  tree: {
    type: Object,
    required: true,
  },
  marginLevel: {
    type: Number,
    default: 20,
  },
  withBg: {
    type: Boolean,
    default: true,
  },
  focusedNode: {
    type: Object,
    default: () => ({}),
  },
  onlyLeafNodeSelectable: {
    type: Boolean,
    default: false,
  },
  highlightTerm: {
    type: String,
    default: '',
  },
})

// Refs
const markedRef = ref(null)

// Computed
const isNodeFocused = computed(() => {
  return props.node && props.focusedNode && props.node.id === props.focusedNode.id
})

const style = computed(() => {
  return {
    marginLeft: `${depth.value * props.marginLevel}px`,
  }
})

const depth = computed(() => {
  return props.node.state?.depth || 0
})

// Lifecycle
onMounted(() => {
  setTimeout(() => {
    if (markedRef.value && typeof markedRef.value.markText === 'function') {
      markedRef.value.markText()
    }
  }, 300)
})
</script>

<style lang="less" scoped>
.title-container {
  padding: 4px 8px;
  border-radius: 0.375rem;

  &.with-bg {
    color: var(--page-text-color);
    background: var(--gradient-bg);
    border: 1px solid var(--border-color-light);
  }

  &:hover {
    background: var(--dropdown-hover-bg);
  }
}

.tree-node-item.active {
  .title-container {
    background: var(--dropdown-hover-bg);
  }
}

.tree-node-item.cursor-not-allowed {
  opacity: 0.6;
}

.horizontal-line,
.vertical-line {
  position: absolute;
  background: var(--border-color);
}

.horizontal-line {
  height: 1px;
}

.vertical-line {
  width: 1px;
}
</style>
