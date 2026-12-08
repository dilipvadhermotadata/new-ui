<template>
  <FlotoDropdownPicker
    :model-value="currentValue"
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
    :mandatory="mandatory"
    @update:modelValue="handleUpdate"
    @change="(e) => emit('change', e)"
    @selected="(e) => emit('selected', e)"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useContractTypeComputed, useContractTypeMethods } from '@/state/contract-type'

defineOptions({ name: 'ContractTypePicker' })

const props = defineProps({
  searchable: { type: Boolean, default: true },
  mandatory: { type: Boolean, default: false },
  // Vue 3 v-model support only
  modelValue: { type: [String, Number], default: undefined },
})

const emit = defineEmits(['update:modelValue', 'change', 'selected'])

const unassignedValue = ref(0)

const { contractTypeOptions } = useContractTypeComputed()
const { fetchContractTypes } = useContractTypeMethods()

const options = computed(() => contractTypeOptions.value)

// Use modelValue directly
const currentValue = computed(() => props.modelValue)

const isLoaded = computed(() => Array.isArray(options.value) && options.value.length > 0)

const setDefaultValue = () => {
  if (
    isLoaded.value &&
    (props.modelValue === undefined || props.modelValue === null) &&
    props.mandatory
  ) {
    const defaultValue = options.value[0]
    if (defaultValue) {
      nextTick(() => {
        emit('change', defaultValue.key)
        emit('update:modelValue', defaultValue.key)
      })
    }
  }
}

watch(
  isLoaded,
  () => {
    setDefaultValue()
  },
  { immediate: true }
)

onMounted(() => {
  if (!isLoaded.value) {
    fetchContractTypes()
  } else {
    setDefaultValue()
  }
})

function handleUpdate(v) {
  emit('update:modelValue', v)
  emit('change', v)
}
</script>
