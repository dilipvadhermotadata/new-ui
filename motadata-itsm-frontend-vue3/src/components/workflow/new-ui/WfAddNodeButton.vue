<template>
  <!-- The "+" add-node affordance shown on a node's output stub / on edges.
       Visual only — in the canvas this is rendered inside the Vue Flow source
       <Handle> overlay (see WorkflowNode.vue). Stop propagation at the call
       site with `nodrag nopan` + @click.stop so Vue Flow doesn't hijack it. -->
  <MButton
    variant="transparent"
    class="wf-add-node-btn"
    :class="sizeClass"
    :aria-label="t('add_node')"
    @click="$emit('click', $event)"
  >
    <MIcon name="plus" size="xs" class="text-(--primary-button-text)!" />
  </MButton>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'WfAddNodeButton' })

const { t } = useI18n()

const props = defineProps({
  size: {
    type: String,
    default: 'md', // 'sm' | 'md'
    validator: (v) => ['sm', 'md'].includes(v),
  },
})

defineEmits(['click'])

// Keep the `wf-add-node-btn--*` hook class (JS/tests) alongside Tailwind sizing.
const sizeClass = computed(() => {
  const map = { sm: 'wf-add-node-btn--sm w-3.5 h-3.5', md: 'wf-add-node-btn--md w-[18px] h-[18px]' }
  return map[props.size]
})
</script>

<style lang="less" scoped src="./WfAddNodeButton.less"></style>
