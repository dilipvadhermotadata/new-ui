<template>
  <div>
    <FlotoConfirmModal
      v-model="showConfirmModal"
      no-icon-shadow
      v-bind="$attrs"
      @cancel="handleCancel"
      @confirm="handleConfirm"
    >
      <template v-slot:trigger>
        <!-- Radio group for selecting options (yes/no). Controlled by local currentValue. -->
        <MRadioGroup v-model="currentValue" as-button :options="options" :disabled="disabled" />
      </template>

      <template v-slot:icon>
        <slot name="icon">
          <MIcon
            name="exclamation-circle"
            class="w-full text-secondary-orange justify-center flex"
            size="3x"
          />
        </slot>
      </template>

      <template v-slot:title>
        <slot name="title">Confirmation</slot>
      </template>

      <template v-slot:message>
        <slot name="message">{{ message }}</slot>
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ConfirmButton',
})

// Props
const props = defineProps({
  modelValue: { type: [Boolean, String, Number], required: true }, // Vue 3 v-model prop
  confirm: { type: Boolean, default: false },
  options: { type: Array, default: () => [] },
  disabled: { type: Boolean, default: false },
  message: { type: String, default: undefined },
})

// Emits
const emit = defineEmits(['update:modelValue']) // Vue 3 v-model event

// Composables
const { t } = useI18n()

// Reactive data
const showConfirmModal = ref(false)
const pendingValue = ref(null)

// Computed properties
const currentValue = computed({
  get() {
    return props.modelValue
  },
  set(newValue) {
    // Check if we need confirmation
    const needsConfirmation =
      props.confirm || (props.confirmCheckerFn && props.confirmCheckerFn(newValue))

    if (needsConfirmation) {
      // Store the pending value and show modal
      pendingValue.value = newValue
      showConfirmModal.value = true
    } else {
      // Emit immediately
      emit('update:modelValue', newValue)
    }
  },
})

// Methods
const handleConfirm = () => {
  // Emit the pending value
  emit('update:modelValue', pendingValue.value)
  showConfirmModal.value = false
  pendingValue.value = null
}

const handleCancel = () => {
  showConfirmModal.value = false
  pendingValue.value = null
}
</script>
