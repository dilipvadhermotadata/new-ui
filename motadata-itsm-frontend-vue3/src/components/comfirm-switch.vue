<template>
  <span>
    <MSwitch
      :checked="currentValue"
      v-bind="$attrs"
      :disabled="disabled"
      :size="size"
      @change="confirmChangeSwitch"
    />
    <FlotoConfirmModal
      v-model="showConfirmModal"
      no-icon-shadow
      @cancel="handleCancel"
      @confirm="handleConfirm"
    >
      <template v-slot:icon>
        <slot name="icon">
          <MIcon
            name="exclamation-circle"
            class="w-full text-secondary-orange justify-center flex"
            size="3x"
          />
        </slot>
      </template>
      <template v-slot:message>
        <slot name="message">
          {{ confirmMessage }}
        </slot>
      </template>
    </FlotoConfirmModal>
  </span>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ConfirmSwitch',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: Boolean, required: true },
  confirm: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  size: { type: String, default: 'default' },
  message: { type: String, default: undefined },
  messageOn: { type: String, default: undefined },
  messageOff: { type: String, default: undefined },
  confirmCheckerFn: { type: Function, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const currentValue = ref(props.modelValue)
const showConfirmModal = ref(false)

const confirmMessage = computed(() => {
  if (props.message) return props.message
  if (currentValue.value && props.messageOn) return props.messageOn
  if (!currentValue.value && props.messageOff) return props.messageOff
  return t('confirm_reset_form')
})

watch(
  () => props.modelValue,
  (newValue) => {
    currentValue.value = newValue
  },
  { immediate: true }
)

function confirmChangeSwitch(newValue) {
  currentValue.value = newValue
  if (props.confirmCheckerFn && props.confirmCheckerFn(newValue)) {
    showConfirmModal.value = true
    return
  }
  if (props.confirm) {
    showConfirmModal.value = true
  } else {
    emit('update:modelValue', currentValue.value)
  }
}

function handleConfirm() {
  emit('update:modelValue', currentValue.value)
  showConfirmModal.value = false
}

function handleCancel() {
  currentValue.value = props.modelValue
  showConfirmModal.value = false
}
</script>
