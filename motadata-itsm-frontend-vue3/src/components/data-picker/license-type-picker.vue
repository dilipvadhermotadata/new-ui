<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :disabled="isDisabled"
    :mandatory="mandatory"
    :model-value="modelValue"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  />
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license'
import { computed } from 'vue'
const { t } = useI18n()

defineOptions({ name: 'LicensePicker' })

const props = defineProps({
  modelValue: [String, Number],
  mandatory: {
    type: Boolean,
    default: false,
  },
  // Bulk update sets the type directly, so it must stay editable whatever the product license is.
  lockToLicense: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { userLicenseType } = useLicenseComputed()

const options = computed(() => [
  { text: t('named_user'), key: 'named_user' },
  { text: t('concurrent_user'), key: 'concurrent_user' },
])

const isDisabled = computed(
  () => props.lockToLicense && ['concurrent', 'named'].includes(userLicenseType.value)
)
</script>
