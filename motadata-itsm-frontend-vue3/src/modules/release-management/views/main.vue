<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute, onBeforeRouteLeave } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useReleaseRiskTypeMethods } from '@/state/release-risk-type/helpers'
import { useReleaseReasonTypeMethods } from '@/state/release-reason-type/helpers'
import { useReleaseTypeMethods } from '@/state/release-type/helpers'

defineOptions({ name: 'ReleaseManagementModule' })

const { tc, t } = useI18n()
const router = useRouter()

const { myAllowedModules } = usePreferenceComputed()
const { fetchReleaseRiskTypes } = useReleaseRiskTypeMethods()
const { fetchReleaseReasonTypes } = useReleaseReasonTypeMethods()
const { fetchReleaseTypes } = useReleaseTypeMethods()

const hasPermission = ref(false)

// created() logic
if (myAllowedModules.value.indexOf('admin.release_management') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

onBeforeRouteLeave((to, from, next) => {
  if (from.name && from.name.indexOf('risk-type') >= 0) {
    fetchReleaseRiskTypes()
  }
  if (from.name && from.name.indexOf('reason-type') >= 0) {
    fetchReleaseReasonTypes()
  }
  if (from.name && from.name.indexOf('release-type') >= 0) {
    fetchReleaseTypes()
  }
  next()
})
</script>
