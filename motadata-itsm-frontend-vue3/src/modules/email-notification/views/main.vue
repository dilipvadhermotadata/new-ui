<template>
  <FlotoModule>
    <RouterView :key="$route.fullPath" />
  </FlotoModule>
</template>

<script setup>
defineOptions({ name: 'EmailNotificationModule' })
</script>
