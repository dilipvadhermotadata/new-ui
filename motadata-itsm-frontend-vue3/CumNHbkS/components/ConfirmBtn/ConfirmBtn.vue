<template>
  <a-popconfirm
    :cancel-text="cancelText"
    :destroy-tooltip-on-hide="true"
    :ok-text="okText"
    :ok-type="okType"
    :placement="placement"
    :get-popup-container="getContainer"
    ref="popConfirm"
    overlay-class-name="confirm-btn-overlay"
    @cancel="handleCancel"
    @confirm="handleConfirm"
    @openChange="OpenChange"
    :overlay-style="overlayStyle"
  >
    <template v-slot:icon>
      <slot name="icon">
        <m-icon class="pull-left text-warning" name="exclamation-circle" />
      </slot>
    </template>
    <template v-slot:title>
      <slot name="title">
        <p>Are you sure?</p>
      </slot>
    </template>
    <slot>
      <m-button variant="error">Delete</m-button>
    </slot>
  </a-popconfirm>
</template>

<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { Popconfirm as APopconfirm } from 'ant-design-vue'

import MButton from "../Button"
import MIcon from "../Icon"

defineOptions({
  name: 'MConfirmBtn',
})

const props = defineProps({
  placement: { type: String, default: 'rightBottom' },
  cancelText: { type: String, default: 'Cancel' },
  okText: { type: String, default: 'Yes' },
  okType: { type: String, default: 'danger' },
  overlayStyle: { type: Object, default: () => ({}) },
  getPopupContainer: { type: Function, default: null },
})

const { getPopupContainer, placement, cancelText, okText, okType, overlayStyle } = props
const emit = defineEmits(['show', 'hide', 'confirm', 'cancel', 'openChange'])

const popConfirm = ref(null)
const lastFocusedElement = ref(null)

const hidePopconfirm = () => {
  if (popConfirm.value) {
    popConfirm.value.setVisible(false)
  }
}

const handleCancel = () => {
  emit('cancel')
}

const handleConfirm = () => {
  emit('confirm')
}

const OpenChange = (visible) => {
  if (visible) {
    emit('show')
    nextTick(() => {
      setTimeout(() => {
        focusPopoverButtons()
      }, 10)
    })
  } else {
    emit('hide')
    nextTick(() => {
      if (lastFocusedElement.value) {
        lastFocusedElement.value.focus()
      }
    })
  }
}

const focusPopoverButtons = () => {
  lastFocusedElement.value = document.activeElement

  setTimeout(() => {
    const popover = document.querySelector('.ant-popover')
    if (popover) {
      const buttons = popover.querySelectorAll('button')
      if (buttons.length) {
        buttons[0].focus()
      }
    }
  }, 10)
}

const getContainer = () => {
  return getPopupContainer ? getPopupContainer() : document.body
}

const setupPanelScrollListeners = () => {
  const handler = hidePopconfirm
  const panels = document.body.querySelectorAll('.__panel')

  panels.forEach((panel) => {
    panel.addEventListener('scroll', handler)
  })

  onBeforeUnmount(() => {
    panels.forEach((panel) => {
      panel.removeEventListener('scroll', handler)
    })
  })
}

onMounted(() => {
  setupPanelScrollListeners()
})
</script>

<style scoped>
.ant-popover {
  outline: none;
}
</style>
