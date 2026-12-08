<template>
  <div class="flex">
    <FlotoDropdownPicker
      class="flex-1"
      :model-value="timeType"
      :options="[...options, { text: tc('custom'), key: 'custom' }]"
      v-bind="attrs"
      @update:model-value="handleValueChange"
      @selected="handleSelected"
    />
    <FlotoFormItem
      v-if="timeType === 'custom'"
      v-model="fromValue"
      class="pl-4"
      rules="required"
      :validation-label="t('value')"
    >
      <FlotoDatePicker
        v-model="fromValue"
        :show-time="inputType === 'dateTimeVariable'"
        :placeholder="t('select')"
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DateVariablePicker',
})

const props = defineProps({
  modelValue: {
    type: [Array, Number, String, Object, Boolean],
    default: undefined,
  },
  inputType: { type: String, default: undefined },
  valueType: { type: String, default: 'string' },
  directInput: { type: Boolean, default: false },
  options: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['change', 'selected', 'update:modelValue'])

const { t, tc } = useI18n()
const attrs = useAttrs()

// Initialize timeType based on value
let initialTimeType = ''
if (props.modelValue) {
  initialTimeType = /^[a-z]/.test(props.modelValue) ? props.modelValue : 'custom'
}

const timeType = ref(initialTimeType)
const fromValue = ref(props.modelValue)

const selectedValue = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('change', v)
    emit('update:modelValue', v)
  },
})

const handleSelected = (valueOption) => {
  if (valueOption) {
    emit('selected', valueOption)
  }
}

const handleValueChange = (value) => {
  timeType.value = value
  if (timeType.value !== 'custom') {
    emit('change', timeType.value)
    emit('update:modelValue', timeType.value)
  } else {
    const v = fromValue.value || undefined
    if (/^[a-z]/.test(v)) {
      fromValue.value = undefined
    }
    const emitValue = /^[a-z]/.test(v) ? undefined : v
    emit('change', emitValue)
    emit('update:modelValue', emitValue)
    nextTick(() => {
      timeType.value = 'custom'
    })
  }
}

watch(
  () => props.modelValue,
  (newValue) => {
    if (!newValue) {
      timeType.value = ''
    }
  }
)

watch(fromValue, (newValue) => {
  emit('change', newValue)
  emit('update:modelValue', newValue)
})
</script>
