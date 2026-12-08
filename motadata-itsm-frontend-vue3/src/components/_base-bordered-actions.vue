<template>
  <div
    class="bordered-actions"
    :class="{ active: isActive, [size]: true, 'action-hidden': disabled }"
    v-bind="$attrs"
    @mouseenter="isMouseActive = true"
    @mouseleave="isMouseActive = false"
  >
    <div v-if="!disabled" class="control-action-div">
      <div class="internal-actions flex">
        <slot name="actions" />
      </div>
    </div>
    <slot />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

defineOptions({
  name: 'FlotoBorderedActions',
  inheritAttrs: false,
})

const props = defineProps({
  active: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: 'default' },
})

const isMouseActive = ref(false)

const isActive = computed(() => {
  if (props.disabled) return false
  return props.active || isMouseActive.value
})
</script>

<style lang="less" scoped>
.bordered-actions {
  position: relative;

  &:not(.action-hidden) {
    // padding-top: 0.5rem;
    padding-bottom: 0;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }

  .control-action-div {
    position: absolute;
    top: -43px;
    right: 5px;
    z-index: 2;
    display: none;
    opacity: 0;
    padding: 0.25rem;
    color: var(--primary);
    background-color: var(--neutral-lightest);
    border-radius: 8px 8px 0 0;
    transition: all 0.2s ease;

    .internal-actions {
      :deep(a),
      :deep(button) {
        color: inherit;
      }
    }
  }

  &.small {
    .control-action-div {
      top: -28px;
      padding: 0.2rem;
    }
  }

  &.active {
    &:not(.transparent) {
      border-radius: 8px;
      outline: 1px dashed var(--border-color);
    }

    .control-action-div {
      display: block;
      opacity: 1;
    }
  }
}
</style>
