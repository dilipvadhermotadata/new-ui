<template>
  <FlotoModule>
    <template v-if="hasPermission">
      <RouterView :key="$route.fullPath" />
    </template>
  </FlotoModule>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useRiskTypeMethods } from '@/state/risk-type/helpers'
import { useReasonTypeMethods } from '@/state/reason-type/helpers'
import { useChangeTypeMethods } from '@/state/change-type/helpers'

defineOptions({ name: 'ChangeManagementModule' })

const router = useRouter()
const { myAllowedModules } = usePreferenceComputed()
const { fetchRiskTypes } = useRiskTypeMethods()
const { fetchReasonTypes } = useReasonTypeMethods()
const { fetchChangeTypes } = useChangeTypeMethods()

const hasPermission = ref(false)

// created() logic - top level
if (myAllowedModules.value.indexOf('admin.change_management') === -1) {
  router.replace({ name: '404' })
} else {
  hasPermission.value = true
}

onBeforeRouteLeave((_to, from, next) => {
  if (from.name && from.name.indexOf('risk-type') >= 0) {
    fetchRiskTypes()
  }
  if (from.name && from.name.indexOf('reason-type') >= 0) {
    fetchReasonTypes()
  }
  if (from.name && from.name.indexOf('change-type') >= 0) {
    fetchChangeTypes()
  }
  next()
})
</script>
