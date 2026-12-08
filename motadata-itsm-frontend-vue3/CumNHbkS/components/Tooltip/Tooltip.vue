<template>
  <ATooltip
    :destroyTooltipOnHide="true"
    :disabled="props.disabled"
    :mouseEnterDelay="props.mouseEnterDelay"
    :mouseLeaveDelay="props.mouseLeaveDelay"
    :overlayClassName="withOverlayClass(props.overlayClassName)"
    :overlayStyle="props.overlayStyle"
    :placement="props.placement"
    :trigger="props.trigger"
    :open="isOpen"
    @openChange="visibleChange"
  >
    <template #title>
      <slot>Sample Tooltip</slot>
    </template>
    <slot :hide="hide" :show="show" :toggle="toggle" name="trigger">Tooltip trigger</slot>
  </ATooltip>
</template>

<script setup>
import { Tooltip as ATooltip } from 'ant-design-vue'

import { useVisibility } from '../../composables/toggle'
import { withOverlayClass } from '../../composables/overlayClass'

defineOptions({
  name: 'MTooltip',
})

const props = defineProps({
  disabled: {
    type: Boolean,
    default: false,
  },
  trigger: {
    type: String,
  },
  placement: {
    type: String,
  },
  mouseEnterDelay: {
    type: Number,
  },
  mouseLeaveDelay: {
    type: Number,
  },
  overlayClassName: {
    type: String,
  },
  overlayStyle: {
    type: Object,
  },
})

const emit = defineEmits(['show', 'visibleChange', 'hide'])
const { isOpen, visibleChange, hide, show, toggle } = useVisibility(props, emit)

</script>
