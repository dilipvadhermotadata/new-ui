<template>
  <div>
    <Brain v-if="startPoint" :key="startPoint.data.guid" :brain="startPoint" :can-delete="false" />
    <Brain v-for="brain in brainList" :key="brain.data.guid" :brain="brain" :can-delete="true" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Brain from './brain.vue'

defineOptions({ name: 'Brains' })

const props = defineProps({
  brains: { type: Array, default: () => [] },
})

const startPoint = computed(() => {
  return props.brains.find((b) => b.data.id === -1)
})

const brainList = computed(() => {
  return props.brains.filter((b) => b.data.id !== -1)
})
</script>
