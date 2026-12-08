<template>
  <div class="flex flex-1" :class="{ 'datetime-value-input--custom': dateType === 'custom' }">
    <div
      class="items-center justify-center pr-2"
      :class="[dateType === 'custom' ? 'w-2/5' : '!w-fit']"
    >
      <FlotoDropdownPicker
        v-model="dateType"
        as-input
        :get-popup-container="$attrs['get-popup-container']"
        :allow-clear="false"
        :options="dateTypeOptions"
      />
    </div>
    <FlotoDatePicker
      v-if="dateType === 'custom'"
      :model-value="modelValue"
      class="flex-1"
      :show-time="showTime"
      @change="handleChange"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'

defineOptions({ name: 'DatetimeValueInput' })

const props = defineProps({
  modelValue: {
    type: [Number, String],
    default: undefined,
  },
  showTime: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const $attrs = useAttrs()
const { t, tc } = useI18n()

const localDateValue = ref(getInitialDateType())

function getInitialDateType() {
  if (
    props.modelValue === Constants.CURRENT_DATE_TIME_VALUE ||
    props.modelValue === Constants.CURRENT_DATE_TIME
  ) {
    return 'current_date_time'
  }
  if (
    props.modelValue === Constants.CURRENT_DATE_VALUE ||
    props.modelValue === Constants.CURRENT_DATE_TODAY
  ) {
    return 'current_date'
  }
  return 'custom'
}

const dateType = computed({
  get: () => localDateValue.value,
  set: (value) => {
    if (value === 'current_date') {
      emit('update:modelValue', Constants.CURRENT_DATE_VALUE)
    } else if (value === 'current_date_time') {
      emit('update:modelValue', Constants.CURRENT_DATE_TIME_VALUE)
    } else {
      emit('update:modelValue', 0)
    }
    localDateValue.value = value
  },
})

const dateTypeOptions = computed(() => {
  const options = [
    {
      text: t('current_date'),
      key: 'current_date',
    },
  ]
  if (props.showTime && $attrs['is-workflow-module']) {
    options.push({
      text: t('current_date_time'),
      key: 'current_date_time',
    })
  }
  options.push({
    text: tc('custom'),
    key: 'custom',
  })
  return options
})

watch(
  () => props.modelValue,
  (newValue, oldValue) => {
    if (
      (oldValue === Constants.CURRENT_DATE_VALUE ||
        oldValue === Constants.CURRENT_DATE_TODAY ||
        oldValue === Constants.CURRENT_DATE_TIME_VALUE ||
        oldValue === Constants.CURRENT_DATE_TIME) &&
      !newValue
    ) {
      localDateValue.value = 'custom'
    }
  }
)

function handleChange(val) {
  emit('update:modelValue', val)
}
</script>
