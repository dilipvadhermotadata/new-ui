<template>
  <APopover
    :open="state"
    :trigger="trigger"
    :placement="placement"
    :get-popup-container="resolvedGetPopupContainer"
    :overlay-class-name="overlayClassName"
    :disabled="disabled"
    :autoAdjustOverflow="autoAdjustOverflow"
    @openChange="handleOpenChange"
  >
    <template #content>
      <div class="ant-popover-inner-content" :style="overlayStyle" :class="overlayClassName">
        <slot />
      </div>
    </template>
    <div>
      <slot name="trigger" />
    </div>
  </APopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Popover as APopover } from 'ant-design-vue'

defineOptions({
  name: 'MPopper',
})

const props = defineProps({
  open: { type: Boolean, default: false },
  controlled: { type: Boolean, default: false },
  trigger: { type: [String, Array], default: 'click' },
  placement: { type: String, default: 'auto' },
  getPopupContainer: { type: Function, default: undefined },
  overlayClassName: { type: [String, Object, Array], default: undefined },
  disabled: { type: Boolean, default: false },
  overlayStyle: { type: Object, default: () => ({}) },
  autoAdjustOverflow: { type: [Boolean, Object], default: true },
})

const emit = defineEmits(['show', 'hide'])

const isVisible = ref(false)

const state = computed(() => (props.controlled ? props.open : isVisible.value))

const resolvedGetPopupContainer = (node) => {
  if (props.getPopupContainer) return props.getPopupContainer(node)
  return document.body
}

watch(
  () => props.open,
  (val) => {
    if (props.controlled) {
      isVisible.value = val
    }
  },
  { immediate: true }
)

const handleOpenChange = (nextOpen) => {
  if (!props.controlled) {
    isVisible.value = nextOpen
  }
  if (nextOpen) emit('show')
  else emit('hide')
}
</script>
