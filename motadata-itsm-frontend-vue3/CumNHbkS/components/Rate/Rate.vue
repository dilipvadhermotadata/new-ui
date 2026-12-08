<template>
  <a-rate
    :allowClear="allowClear"
    :allowHalf="allowHalf"
    :autoFocus="autoFocus"
    :count="count"
    :defaultValue="defaultValue"
    :disabled="disabled"
    @change="handleChange"
    v-bind="attrs"
  >
    <template #character v-if="$slots.default">
      <slot />
    </template>
  </a-rate>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Rate as ARate } from 'ant-design-vue'

defineOptions({
  name: 'MRate',
})

const props = defineProps({
  allowClear: {
    type: Boolean,
    default: true,
  },
  allowHalf: {
    type: Boolean,
    default: true,
  },
  autoFocus: {
    type: Boolean,
  },
  count: {
    type: Number,
  },
  defaultValue: {
    type: Number,
  },
  disabled: {
    type: Boolean,
  },
})

const emit = defineEmits(['change'])

const innerValue = ref(undefined)

watch(
  () => props.value,
  (newValue) => {
    innerValue.value = newValue
  },
  { immediate: true },
)

const attrs = computed(() => {
  const { value, ...restAttrs } = props
  if (innerValue.value || value) {
    restAttrs.value = innerValue.value || value
  }
  return restAttrs
})

function handleChange(value) {
  emit('change', value)
}
</script>
