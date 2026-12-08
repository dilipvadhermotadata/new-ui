<template>
  <Transition appear>
    <h4>Loading</h4>
  </Transition>
</template>

<script setup>
defineOptions({
  name: 'Loading',
  page: {
    title: 'Loading page...',
    meta: [{ name: 'description', content: 'Loading page...' }],
  },
})
</script>
