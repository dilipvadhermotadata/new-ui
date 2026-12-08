<template>
  <MConfirmBtn
    :placement="placement"
    :ok-text="okText"
    :cancel-text="cancelText"
    :overlay-style="{ zIndex: 9999, ...(maxWidth ? { maxWidth } : {}) }"
    :disabled="isDisabled"
    v-bind="attrs"
    @hide="emit('cancel')"
    @cancel="emit('cancel')"
    @confirm="handleConfirm"
    v-on="filteredListeners"
  >
    <template #title>
      {{ message }}
    </template>
    <slot name="trigger">
      <a
        href="javascript:;"
        :aria-label="ariaLabel || t('delete')"
        class="!text-secondary-red delete-button inline-flex"
        :disabled="isDisabled || undefined"
        @click.stop="handleTrigger"
        @keydown.enter.stop="handleTrigger"
        v-on="filteredListeners"
      >
        <slot>
          <MTooltip v-if="showTooltip">
            <template #trigger>
              <MButton v-if="!onlyIcon" variant="default" class="delete-icon-button rounded">
                <MIcon :size="size" name="trash-alt" />
              </MButton>
              <MButton v-else variant="default" class="button-neutral-lighter rounded p-0">
                <MIcon :size="size" name="trash-alt" class="text-secondary-red p-1" />
              </MButton>
            </template>
            {{ t('delete') }}
          </MTooltip>
          <MButton v-else-if="!onlyIcon" variant="default" class="delete-icon-button rounded">
            <MIcon :size="size" name="trash-alt" />
          </MButton>
          <MIcon v-else :size="size" name="trash-alt" class="text-secondary-red p-1" />
        </slot>
      </a>
    </slot>
  </MConfirmBtn>
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FlotoDeleteBtn' })

const props = defineProps({
  message: { type: String, required: true },
  okText: { type: String, default: '' },
  cancelText: { type: String, default: '' },
  maxWidth: { type: String, default: undefined },
  placement: { type: String, default: 'bottomRight' },
  showTooltip: { type: Boolean, default: true },
  ariaLabel: { type: String, default: undefined },
  border: { type: Boolean, default: true },
  onlyIcon: { type: Boolean, default: false },
  size: { type: String, default: 'md' },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['cancel', 'confirm', 'trigger'])
const { t } = useI18n()
const attrs = useAttrs()

// Check if disabled via props or attrs
const isDisabled = computed(
  () => props.disabled || attrs.disabled === '' || attrs.disabled === true
)

// Computed properties
const filteredListeners = computed(() => {
  const { confirm, cancel, ...rest } = attrs
  // Filter out non-function attributes to prevent passing strings as event handlers
  const filtered = {}
  Object.entries(rest).forEach(([key, value]) => {
    if (
      typeof value === 'function' ||
      (Array.isArray(value) && value.every((v) => typeof v === 'function'))
    ) {
      filtered[key] = value
    }
  })
  return filtered
})

const okText = computed(() => props.okText || t('yes'))
const cancelText = computed(() => props.cancelText || t('cancel'))

// Event handlers that check disabled state
const handleTrigger = () => {
  if (!isDisabled.value) {
    emit('trigger')
  }
}

const handleConfirm = () => {
  if (!isDisabled.value) {
    emit('confirm')
  }
}
</script>
<style lang="less" scoped>
.text-secondary-red {
  color: var(--secondary-red);
}
</style>
