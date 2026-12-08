<template>
  <div>
    <slot v-if="!showInput" name="trigger">
      <div class="flex items-center justify-between cursor-pointer" @click="handleShowInput">
        <span v-if="textValue">{{ formatedValue(modelValue) }}</span>
        <span v-else class="text-neutral-lighter">{{ t('select') }}</span>
        <MIcon name="clock" />
      </div>
    </slot>
    <FlotoForm v-else class="flex items-center" @submit="update">
      <div class="flex w-full">
        <MInputGroup compact class="!flex w-full">
          <div class="flex-1 flex">
            <MInputNumber
              id="estimated-time-picker-input"
              v-model:value="textValue"
              :min="min"
              :max="max"
              :disabled="disabled"
              :precision="precision"
              :auto-focus="!asInput"
              :placeholder="tc(currentType, 3)"
              class="!w-full flex-1 !rounded-r-none !border-r-0"
            />
          </div>
          <MSelect
            v-if="!hideUnitSelection && durationOptions.length > 1"
            v-model:value="currentType"
            placeholder="Select"
            :options="durationOptions"
            as-input
            :disabled="disabled"
            :dropdown-match-select-width="false"
            :allow-clear="false"
            class="flex-shrink-0 min-w-[100px] !border-r-0"
            input-classes="rounded-tl-none rounded-bl-none !text-[var(--page-text-color)] !bg-[var(--page-background-color)] !border-[var(--border-color)] !border-l-0 !border-r-0 !rounded-tl-none !rounded-bl-none"
            dropdown-class-name="estimated-time-dropdown"
            @change="handleUnitChange"
          />
          <div
            v-else-if="!hideUnitSelection"
            class="!inline-flex h-8 px-2 bg-neutral-lightest items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
          >
            {{ durationOptions[0].text }}
          </div>
        </MInputGroup>
      </div>
      <template v-slot:submit="{ submit }">
        <div v-if="!asInput" class="flex ml-2">
          <a
            title="Update"
            href="javascript:;"
            class="text-secondary-green font-semibold hover:text-secondary-green"
            @click="submit"
          >
            <MIcon name="check" size="lg" />
          </a>
          <a
            href="javascript:;"
            title="Cancel"
            class="ml-3 text-secondary-red font-semibold hover:text-secondary-red"
            @click="showInput = false"
          >
            <MIcon name="times" size="lg" />
          </a>
        </div>
        <span v-else />
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
const { tc, t } = useI18n()

defineOptions({
  name: 'FlotoEstimatedTimePicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  disabled: { type: Boolean, default: false },
  min: { type: Number, default: 0 },
  max: { type: Number, default: undefined },
  timeUnit: { type: String, default: undefined },
  hideUnitSelection: { type: Boolean, default: false },
  asInput: { type: Boolean, default: false },
  useAsDistanceRange: { type: Boolean, default: false },
  allowedUnits: {
    type: Array,
    default() {
      return ['hours']
    },
  },
  additionalUnits: {
    type: Array,
    default() {
      return []
    },
  },
  precision: {
    type: Number,
    default() {
      return 0
    },
  },
})

const emit = defineEmits(['update:modelValue', 'change', 'update:timeUnit'])

const textValue = ref(0)
const currentType = ref(props.timeUnit || 'hours')
const showInput = ref(props.asInput)

const durationOptions = computed(() => {
  let allOptions = [
    { text: tc('minutes', 3), value: 'minutes', key: 'minutes' },
    { text: tc('hours', 3), value: 'hours', key: 'hours' },
    { text: tc('days', 3), value: 'days', key: 'days' },
    { text: tc('months', 3), value: 'months', key: 'months' },
  ].concat(props.additionalUnits)

  if (props.allowedUnits.length) {
    allOptions = allOptions.filter(({ value }) => props.allowedUnits.indexOf(value) >= 0)
  }
  return allOptions
})

const formatedValue = (value) => {
  return value ? +value : 0
}

const handleShowInput = () => {
  if (props.disabled) {
    return
  }
  showInput.value = true
}

const convertValueForText = () => {
  const formatedVal = formatedValue(props.modelValue)
  if (props.timeUnit) {
    return formatedVal
  }
  if (formatedVal) {
    const m = Moment.duration(formatedVal, 'milliseconds')
    return m.as(currentType.value)
  }
  return props.min || 0
}

const handleUnitChange = (newUnit) => {
  emit('update:timeUnit', newUnit)
  if (props.asInput) {
    nextTick(() => update())
  }
}

const update = () => {
  let v = textValue.value

  if (props.precision > 0) {
    v = parseFloat(v)
  } else {
    v = parseInt(v)
  }

  if (v === 0 || isNaN(v) || v === null || v === undefined) {
    emit('update:modelValue', 0)
    emit('change', 0)
  } else {
    let newValue
    if (props.timeUnit) {
      newValue = v
    } else {
      const m = Moment.duration(v, currentType.value)
      newValue = m.asMilliseconds()
    }

    emit('update:modelValue', newValue)
    emit('change', newValue)
  }

  if (!props.asInput) {
    showInput.value = false
  }
}

const reset = () => {
  showInput.value = false
  textValue.value = convertValueForText()
}

watch(
  () => props.modelValue,
  (newValue) => {
    textValue.value = convertValueForText()
  },
  { immediate: true }
)

watch(
  () => props.timeUnit,
  (newUnit) => {
    if (newUnit) {
      currentType.value = newUnit
    }
  },
  { immediate: true }
)

watch(currentType, (newValue, oldValue) => {
  if (oldValue && newValue !== oldValue) {
    if (textValue.value && !props.timeUnit) {
      const oldDuration = Moment.duration(textValue.value, oldValue)
      textValue.value = oldDuration.as(newValue)
    }

    if (props.asInput) {
      nextTick(() => update())
    }
  }
})

watch(textValue, (newValue, oldValue) => {
  if (props.asInput && newValue !== oldValue) {
    nextTick(() => update())
  }
})

onMounted(() => {
  if (!props.timeUnit && durationOptions.value.length > 0) {
    const firstOption = durationOptions.value[0]
    currentType.value = firstOption.value
    nextTick(() => {
      emit('update:timeUnit', firstOption.value)
    })
  }

  if (formatedValue(props.modelValue) < props.min) {
    nextTick(() => {
      emit('update:modelValue', props.min)
      emit('change', props.min)
    })
  }
})
</script>
