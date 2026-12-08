<template>
  <WaitForInput v-model="formData" @description-change="emit('description-change', $event)" />
</template>

<script setup>
import { computed, inject, nextTick, onMounted } from 'vue'
import WaitForInput from './wait-for-input.vue'

defineOptions({ name: 'WaitForNode' })

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

const node = computed(() => canvasContext?.selectedNode)

const formData = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', {
      unit: 'hours',
      ...value,
      type: 'wait_for',
    })
  },
})

onMounted(() => {
  nextTick(() => {
    emit('update:modelValue', {
      unit: 'hours',
      ...props.modelValue,
      type: 'wait_for',
    })
  })
})
</script>
