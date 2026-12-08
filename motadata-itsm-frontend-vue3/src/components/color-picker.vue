<template>
  <MPopover
    ref="popoverRef"
    trigger="click"
    :placement="placement"
    :open="isOpen"
    :disabled="disabled"
    :get-popup-container="getPopupContainer"
    @update:open="handleVisibleChange"
  >
    <template #trigger="{ show, hide, toggle }">
      <slot name="trigger" :show="show" :hide="hide" :toggle="toggle">
        <div
          ref="buttonRef"
          role="button"
          tabindex="0"
          class="w-fit h-fit cursor-pointer mt-1"
          @click="toggle"
          @keydown.stop.enter="toggle"
        >
          <FlotoDot :bg="getDisplayColor()" class="cursor-pointer" :size="12" />
        </div>
      </slot>
    </template>

    <template #content="{ hide }">
      <div class="color-picker-popover-content">
        <MRow :gutter="0">
          <MCol class="color-picker-container">
            <MRow>
              <MCol>
                <h6 class="text-primary">
                  <slot name="heading" />
                </h6>
              </MCol>
            </MRow>
            <SketchPicker v-model="color" />
            <MRow class="mt-4 justify-end" :gutter="0">
              <MButton variant="primary" rounded class="mx-2" @click="() => onSubmit(hide)">
                {{ t('done') }}
              </MButton>
              <MButton variant="default" rounded @click="() => onCancel(hide)">
                {{ t('cancel') }}
              </MButton>
            </MRow>
          </MCol>
        </MRow>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, watch } from 'vue'
import { SketchPicker } from 'vue-color'
import { useI18n } from '@/composables/useI18n'
import { nextTick } from 'vue'

// Props
const props = defineProps({
  modelValue: { type: String, required: true },
  placement: { type: String, default: 'bottomLeft' },
  disabled: { type: Boolean, default: false },
  getPopupContainer: { type: Function, default: undefined },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

const { t } = useI18n()

// State
const popoverRef = ref(null)
const buttonRef = ref(null)
const color = ref(props.modelValue)
const isOpen = ref(false)

watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal) {
      color.value = newVal
    }
  }
)

function handleVisibleChange(visible) {
  isOpen.value = visible
  if (visible) {
    color.value = props.modelValue || '#000000'
  }
}

function onSubmit(hideFunction) {
  let hexValue
  if (typeof color.value === 'string') {
    hexValue = color.value
  } else if (color.value && color.value.hex) {
    hexValue = color.value.hex
  } else {
    hexValue = props.modelValue || '#000000'
  }

  emit('update:modelValue', hexValue)
  emit('change', hexValue)
  isOpen.value = false
  hideFunction()
}

function onCancel(hideFunction) {
  color.value = props.modelValue || '#000000'
  isOpen.value = false
  hideFunction()
}

function getDisplayColor() {
  if (typeof color.value === 'string') {
    return color.value
  } else if (color.value && typeof color.value === 'object' && color.value.hex) {
    return color.value.hex
  }
  return props.modelValue || '#000000'
}
</script>

<style lang="less" scoped>
.color-picker-popover-content {
  background: var(--page-background-color, #fff);
  border-radius: 4px;
}

.color-picker-container {
  .vc-sketch-picker {
    padding: 0;
    background-color: var(--form-overlay-bg, transparent);
    box-shadow: none;
    border: none;

    .vc-input {
      .vc-input-input {
        color: var(--page-text-color, #333) !important;
        background: #ffffff !important;
        border: 1px solid var(--border-color, #ddd) !important;
        box-shadow: none !important;
        border-radius: 4px !important;
      }
    }

    .field {
      .vc-input-input {
        color: var(--page-text-color, #333) !important;
        background: #ffffff !important;
        border: 1px solid var(--border-color, #ddd) !important;
        box-shadow: none !important;
        border-radius: 4px !important;
      }
    }

    .vc-sketch-field {
      .vc-input-input {
        background: #ffffff !important;
        color: var(--neutral-dark) !important;
        border: 1px solid #ddd !important;
      }
    }

    .vc-sketch-presets {
      border-top: 1px solid var(--border-color, #ddd);
    }
  }
}

:deep(.vc-sketch-picker) {
  .vc-input-input {
    background: #ffffff !important;
    color: var(--neutral-dark) !important;
    border: 1px solid #ddd !important;
  }

  .field .vc-input-input {
    background: #ffffff !important;
    color: var(--neutral-dark) !important;
    border: 1px solid #ddd !important;
  }
}

:deep(.m-popover-content) {
  z-index: 9999;
  background: var(--page-background-color, #fff);
  border: 1px solid var(--border-color, #ddd);
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}
</style>
