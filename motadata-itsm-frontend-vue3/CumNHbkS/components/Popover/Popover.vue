<template>
  <a-popover
    :destroyTooltipOnHide="destroyTooltipOnHide"
    :getPopupContainer="getContainer"
    :mouseEnterDelay="mouseEnterDelay"
    :mouseLeaveDelay="mouseLeaveDelay"
    :overlayClassName="withOverlayClass(overlayClassName)"
    :overlayStyle="overlayStyle"
    :placement="placement"
    :transitionName="transitionName"
    :trigger="trigger"
    :autoAdjustOverflow="autoAdjustOverflow"
    v-model:open="isOpen"
  >
    <slot :hide="hide" :show="show" :toggle="toggle" name="trigger">trigger</slot>
    <template #title v-if="$slots.title">
      <slot :hide="hide" :show="show" :toggle="toggle" name="title">title</slot>
    </template>
    <template #content>
      <slot :hide="hide" :show="show" :toggle="toggle" name="content">
        <slot :hide="hide" :show="show" :toggle="toggle">Sample Popover</slot>
      </slot>
    </template>
  </a-popover>
</template>

<script setup>
import { useVisibility } from '../../composables/toggle'
import { Popover as APopover } from 'ant-design-vue'
import { withOverlayClass } from '../../composables/overlayClass'

import { toRefs } from 'vue'
defineOptions({
  name: 'MPopover',
})
const props = defineProps({
  trigger: {
    type: String,
    default: 'click',
  },
  placement: {
    type: String,
    default: 'bottom',
  },
  transitionName: String,
  mouseEnterDelay: Number,
  mouseLeaveDelay: Number,
  overlayClassName: String,
  overlayStyle: Object,
  visible: Boolean,
  getPopupContainer: Function,
  autoAdjustOverflow: {
    type: Boolean,
    default: true,
  },
  destroyTooltipOnHide: {
    type: Boolean,
    default: true,
  },
})
const {
  trigger,
  placement,
  transitionName,
  mouseEnterDelay,
  mouseLeaveDelay,
  overlayClassName,
  overlayStyle,
  destroyTooltipOnHide,
} = toRefs(props)
const emit = defineEmits(['visibleChange', 'show', 'hide', 'toggle'])

const { isOpen, toggle, show, hide, visibleChange } = useVisibility(props, emit)

function getContainer() {
  const element = props.getPopupContainer
    ? props.getPopupContainer()
    : document.querySelector('.__panel')
  return element || document.body
}

// Expose methods for parent components
defineExpose({
  toggle,
  show,
  hide,
  isOpen,
})
</script>
