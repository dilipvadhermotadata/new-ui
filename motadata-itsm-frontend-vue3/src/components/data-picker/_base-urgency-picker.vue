<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :multiple="multiple"
    :mandatory="mandatory"
    :model-value="modelValue"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import IsEqual from 'lodash/isEqual'
import { useUrgencyComputed, useUrgencyMethods } from '@/state/urgency'

defineOptions({ name: 'FlotoUrgencyPicker' })

const props = defineProps({
  modelValue: { type: [Number, String], default: undefined },
  mandatory: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value', 'set-default-value'])

const { urgencyOptions } = useUrgencyComputed()
const { initUrgencies } = useUrgencyMethods()
const options = computed(() => urgencyOptions.value || [])

const setDefaultValue = () => {
  if (!props.multiple && !props.modelValue && props.mandatory) {
    let def = options.value.find((v) => v.default)
    if (!def) def = options.value[0]
    if (def) {
      emit('update:model-value', def.key)
      emit('set-default-value', def.key)
    }
  }
}

const handleUpdate = (val) => {
  emit('update:model-value', val)
}

watch(options, (n, p) => {
  if (!IsEqual(n, p)) setDefaultValue()
})

watch(
  () => props.modelValue,
  (v) => {
    if ((v === undefined || v === null || v === '') && options.value.length) {
      setDefaultValue()
    }
  }
)

onMounted(() => {
  // Self-heal: warm the global urgency bucket on a cold cross-module load so a
  // persisted urgency id resolves to its label instead of the "---" placeholder.
  // init() dedups when already loaded, so warmed pages incur no extra request.
  if (!options.value.length) initUrgencies()
  setDefaultValue()
})
</script>
