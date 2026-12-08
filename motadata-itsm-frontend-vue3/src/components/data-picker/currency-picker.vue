<template>
  <component
    v-if="isReady"
    :is="
      !asSelect && (showAllCurrencyOptions || disabled || multiple || valueInput)
        ? 'FlotoDropdownPicker'
        : 'MSelect'
    "
    v-bind="{
      placeholder:
        disabled || (!showAllCurrencyOptions && options.length <= 1 && !multiple && !valueInput)
          ? '---'
          : undefined,
      ...$attrs,
    }"
    :model-value="modelValue"
    :value="modelValue"
    :options="options"
    :disabled="
      disabled || (!showAllCurrencyOptions && options.length <= 1 && !multiple && !valueInput)
    "
    :multiple="multiple"
    :mandatory="mandatory"
    :not-found-content="null"
    :searchable="searchable || multiple"
    :style="disabled ? { whiteSpace: 'pre-wrap' } : {}"
    @change="handleChange"
    @update:model-value="handleChange"
  />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import IsEqual from 'lodash/isEqual'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { useCurrencyComputed, useCurrencyMethods } from '@/state/currency/helpers'

defineOptions({
  name: 'CurrencyPicker',
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, String, Object, Array, Boolean],
    default: undefined,
  },
  showAllCurrencyOptions: {
    type: Boolean,
    default: false,
  },
  mandatory: {
    type: Boolean,
    default: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  searchable: {
    type: Boolean,
    default: false,
  },
  valueInput: {
    type: Boolean,
    default: false,
  },
  // Forces the inline MSelect where the default routing would reach for the popover picker.
  // The currency addon on a Currency form field needs the full catalogue and is read-only —
  // both of which mean FlotoDropdownPicker by default — but it has to sit inside the input
  // group beside the amount, where only the select fits.
  asSelect: {
    type: Boolean,
    default: false,
  },
  // Labels options with the bare code (`USD`) instead of `USD - US Dollar`, for the narrow
  // spots where the long name has no room — the currency addon on a form field.
  codeOnly: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change', 'set-default-value'])

// Stores / Composables
const { enabledCurrency } = useOrganizationComputed()
const { currencyIdOptions, allCurrencyIdOptions: allCurrencyOptions } = useCurrencyComputed()

// State
const enabledCurrencyOptions = ref([])
const archivedOptions = ref([])

// Methods
const { fetchCurrency, fetchAllCurrency } = useCurrencyMethods()

const setDefaultValue = () => {
  if (!props.multiple && !props.modelValue && props.mandatory && !props.showAllCurrencyOptions) {
    let defaultValue = options.value[0]
    if (defaultValue) {
      emit('update:modelValue', defaultValue.key)
      emit('change', defaultValue.key)
      emit('set-default-value', defaultValue.key)
    }
  }
}

const handleChange = (value) => {
  if (value === undefined || value === '') {
    emit('update:modelValue', undefined)
    emit('change', undefined)
  } else {
    emit('update:modelValue', value)
    emit('change', value)
  }
}

// Computed
const options = computed(() => {
  if (props.showAllCurrencyOptions) {
    return (allCurrencyOptions.value || []).map((c) => ({
      id: c.id,
      key: c.id,
      text: props.codeOnly ? c.name : `${c.name} - ${c.currencyFullName}`,
      enabled: c.enabled,
    }))
  }
  return enabledCurrencyOptions.value.concat(archivedOptions.value)
})
const isReady = computed(() => {
  if (props.showAllCurrencyOptions) {
    return true // For showAllCurrencyOptions, we fetch async but allow rendering
  }
  return options.value.length > 0
})
// Watchers
watch(options, (newValue, prevValue) => {
  if (!IsEqual(newValue, prevValue)) {
    setDefaultValue()
  }
})

watch(
  currencyIdOptions,
  (newValue, prevValue) => {
    if (!IsEqual(newValue, prevValue) && newValue) {
      enabledCurrencyOptions.value = (newValue || [])
        .filter((f) => enabledCurrency.value && enabledCurrency.value.indexOf(f.id) >= 0)
        .map((c) => ({
          id: c.id,
          key: c.id,
          text: c.name,
        }))
    }
  },
  { immediate: true }
)

// Created (equivalent to Vue 2 created hook)
if (props.showAllCurrencyOptions) {
  fetchAllCurrency()
} else {
  fetchCurrency()
}
if (props.modelValue) {
  const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const allEnabledCurrencyIds = enabledCurrencyOptions.value.map((u) => u.id)
  const missingItems = v.filter((id) => allEnabledCurrencyIds.indexOf(id) === -1)
  if (missingItems.length && !props.showAllCurrencyOptions) {
    emit('update:modelValue', 0)
    emit('change', 0)
  }
} else {
  setDefaultValue()
}
</script>
