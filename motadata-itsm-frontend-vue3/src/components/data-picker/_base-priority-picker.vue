<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :model-value="modelValue"
    :multiple="multiple"
    :mandatory="mandatory"
    @update:model-value="handleUpdate"
  >
    <template v-for="(_, name) in $slots" :key="name" v-slot:[name]="slotProps">
      <slot :name="name" v-bind="slotProps" />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { computed, watch, onMounted } from 'vue'
import IsEqual from 'lodash/isEqual'
import { usePriorityComputed, usePriorityMethods } from '@/state/priority'

defineOptions({ name: 'FlotoPriorityPicker', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: [Number, String, Array], default: undefined },
  mandatory: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:model-value', 'set-default-value'])

const { priorityOptions } = usePriorityComputed()
const { initPriorities } = usePriorityMethods()
const options = computed(() => priorityOptions.value || [])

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
  // Self-heal: warm the global priority bucket on a cold cross-module load so a
  // persisted priority id resolves to its label instead of the "---" placeholder.
  // init() dedups when already loaded, so warmed pages incur no extra request.
  if (!options.value.length) initPriorities()
  setDefaultValue()
})
</script>
