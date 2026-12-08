<template>
  <WaitForUntilInput v-model="formData" @description-change="emit('description-change', $event)" />
</template>

<script setup>
import { computed, inject, nextTick, onMounted } from 'vue'
import WaitForUntilInput from './wait-until-input.vue'

defineOptions({ name: 'WaitForUntilNode' })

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
    return props.modelValue || {}
  },
  set(value) {
    emit('update:modelValue', { ...value, type: 'wait_until' })
  },
})

onMounted(() => {
  nextTick(() => {
    emit('update:modelValue', {
      ...props.modelValue,
      type: 'wait_until',
    })
  })
})
</script>
