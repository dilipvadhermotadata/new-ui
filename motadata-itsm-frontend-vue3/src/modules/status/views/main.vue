<template>
  <FlotoModule>
    <RouterView :key="$route.path" />
  </FlotoModule>
</template>

<script setup>
import Capitalize from 'lodash/capitalize'
import { onBeforeRouteLeave, useRoute } from 'vue-router'
import { useStatusMethods } from '@/state/status/helpers'

defineOptions({
  name: 'StatusModule',
})

const route = useRoute()
const statusMethods = useStatusMethods()

onBeforeRouteLeave((to, from) => {
  const moduleName = from.query.type
  if (moduleName) {
    const methodName = `fetch${Capitalize(moduleName)}Status`
    if (statusMethods[methodName]) {
      statusMethods[methodName]()
    }
  }
})
</script>
