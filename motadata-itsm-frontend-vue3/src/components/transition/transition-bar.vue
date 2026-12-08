<template>
  <div class="stacked-bar">
    <MTooltip v-for="stack in stacks" :key="stack.title">
      <template #trigger>
        <div class="stack" :style="{ background: stack.color, width: stack.width }" />
      </template>
      {{ stack.tooltip }}
    </MTooltip>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import duration from '@/filters/duration'

defineOptions({ name: 'TransitionBar' })

const props = defineProps({
  // Colour comes from the parent so the rail dots can reuse the same one
  stackData: {
    type: Array,
    default: () => [],
  },
})

const stacks = computed(() => {
  const total = props.stackData.reduce((t, item) => t + item.totalDuration, 0) || 1

  return props.stackData.map((s) => ({
    color: s.color,
    title: s.transitionFieldName,
    tooltip: `${s.transitionFieldName}: ${duration(s.totalDuration)}`,
    width: `${(s.totalDuration * 100) / total}%`,
  }))
})
</script>

<style lang="less" scoped>
.stacked-bar {
  display: flex;
  width: 100%;
  height: 16px;
  overflow: hidden;
  border-radius: 8px;
  background: var(--neutral-lighter);
}

.stack {
  // Sub-second statuses must stay visible even at a fraction of a percent
  min-width: 4px;
  height: 100%;
  transition: filter 0.15s;

  &:hover {
    filter: brightness(0.92);
  }
}
</style>
