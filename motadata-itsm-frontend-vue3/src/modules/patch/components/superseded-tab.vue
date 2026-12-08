<template>
  <SupersededGraph :resource="resource" />
</template>

<script setup>
import SupersededGraph from './superseded/superseded-graph.vue'

defineOptions({ name: 'SupersededTab' })

defineProps({
  resource: {
    type: Object,
    default: () => ({}),
  },
})
</script>
