<template>
  <WaitUntilNode
    v-if="node && node.attributes && node.attributes.nodeActionPropKey === 'wait_until'"
    v-model="formData"
    @description-change="emit('description-change', $event)"
  />
  <WaitForNode
    v-else-if="node && node.attributes && node.attributes.nodeActionPropKey === 'wait_for'"
    v-model="formData"
    @description-change="emit('description-change', $event)"
  />
</template>

<script setup>
import { computed, inject } from 'vue'
import WaitUntilNode from '../wait_until/wait-until-node.vue'
import WaitForNode from '../wait_for/wait-for-node.vue'

defineOptions({ name: 'WaitNode' })

const canvasContext = inject('canvasContext')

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
    emit('update:modelValue', value)
  },
})
</script>
