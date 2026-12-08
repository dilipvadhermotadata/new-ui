<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({ name: 'SmartSuggestionsModule' })

const route = useRoute()
const router = useRouter()
const { aiEnabled } = useLicenseComputed()
const { myAllowedModules } = usePreferenceComputed()

const hasPermission = ref(false)

// created() logic — runs at top level
if (myAllowedModules.value.indexOf('admin.ai') === -1) {
  router.replace({ name: '404' })
} else if (!aiEnabled.value) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}
</script>
