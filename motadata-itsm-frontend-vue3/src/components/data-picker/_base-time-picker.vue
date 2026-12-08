<template>
  <MTimePicker
    v-bind="$attrs"
    :value="modelValue"
    :use12-hours="use12Hours"
    :format="timeFormat || 'hh:mm A'"
    :editable="editable"
    @change="handleChange"
    @input-error="handleInputError"
    @input-reset="handleInputReset"
  />
</template>

<script setup>
import { computed, inject } from 'vue'
import { useAuthStore } from '@/state/auth/authStore'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'FlotoTimePicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: [String, Number, Object],
  // Typing is on product-wide; a screen opts out with input-read-only.
  inputReadOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'change', 'input-error', 'input-reset'])

const { t } = useI18n()
const formItemHelper = inject('formItemHelper', null)
const authStore = useAuthStore()
const { organization } = useOrganizationComputed()

const user = computed(() => authStore.user)

const timeFormat = computed(() => {
  let tFormat
  if (organization.value?.timeFormat) {
    tFormat = organization.value.timeFormat
  }
  if (user.value?.timeFormat) {
    tFormat = user.value.timeFormat
  }
  return tFormat
})

const use12Hours = computed(() => {
  return (timeFormat.value || 'hh:mm A').indexOf('A') >= 0
})

// Touch devices keep the picker-only flow so tapping the field does not raise the on-screen keyboard.
const isCoarsePointer =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)').matches
    : false
const editable = computed(() => !props.inputReadOnly && !isCoarsePointer)

const invalidInputMessage = computed(() =>
  t('invalid_time_input', { format: timeFormat.value || 'hh:mm A' })
)

const handleInputError = (text) => {
  formItemHelper?.setExternalError(invalidInputMessage.value)
  emit('input-error', text, invalidInputMessage.value)
}

// Typed text was discarded (Escape), so the field shows a committed value again.
const handleInputReset = () => {
  formItemHelper?.clearExternalError()
  emit('input-reset')
}

const handleChange = (value, moment) => {
  formItemHelper?.clearExternalError()
  emit('update:modelValue', value)
  emit('change', value, moment)
}
</script>
