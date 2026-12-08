<template>
  <FormRulesProvider :module-name="Constants.TASK">
    <FlotoModule>
      <template v-if="hasTaskAccess">
        <RouterView :key="route.fullPath" />
      </template>
    </FlotoModule>
  </FormRulesProvider>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLicenseComputed } from '@state/license/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { usePageMethods } from '@state/page/helpers'
import { useCustomRulesMethods } from '@state/custom-rules/helpers'
import { useTaskPermissions } from '@composables/useTaskPermission'
import { isLoggedIn, isCxoUser } from '@utils/auth'
import { useI18n } from '@/composables/useI18n'
import FormRulesProvider from '@components/providers/form-rules-provider/form-rules-provider.vue'
import Constants from '@/constants'
import { useLicenseStore } from '@state/license'
import { useInitTaskModule } from '../composables/useInitTaskModule'

defineOptions({ name: 'MyTasksModule' })

// Composables
const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const initTaskModule = useInitTaskModule()
const licenseStore = useLicenseStore()
// Store composables
const { availableModules, hasProjectRequesterLicense, license } = useLicenseComputed()

const { myAllowedModules } = usePreferenceComputed()

// Page and custom rules composables
const pageMethods = usePageMethods()
const customRulesMethods = useCustomRulesMethods()

const taskPermissions = useTaskPermissions()

// Reactive data
const hasTaskAccess = ref(false)

// Safely normalize available modules list
const availableModulesInLicense = computed(() =>
  Array.isArray(availableModules?.value) ? availableModules.value : []
)

const hasAnyModuleTaskAccess = computed(() => {
  const modules = [
    Constants.REQUEST,
    Constants.PROBLEM,
    Constants.CHANGE,
    Constants.RELEASE,
    Constants.PROJECT,
    Constants.TASK,
  ]

  return modules.some(
    (module) =>
      myAllowedModules.value.indexOf(taskPermissions.getTaskPermissionString(module, 'view')) !== -1
  )
})

// Page title method (matching Vue 2 pattern)
const page = () => {
  return {
    title: t('my_tasks'),
  }
}

// Access control logic (migrated from Vue 2 beforeRouteEnter)
const checkAccess = async () => {
  // Check license access
  // if (availableModulesInLicense.value.indexOf(Constants.TASK) === -1) {
  //   router.replace({ name: "upgrade-plan" });
  //   return;
  // }
  if (licenseStore.availableModules.indexOf(Constants.TASK) === -1) {
    router.replace({ name: 'upgrade-plan' })
    return
  }
  // Check if user is logged in and is a CXO user
  if (isLoggedIn() && isCxoUser()) {
    router.replace({ name: '404' })
    return
  }

  // Check task access permissions
  if (!hasProjectRequesterLicense.value && !hasAnyModuleTaskAccess.value) {
    router.replace({ name: '404' })
    return
  }

  hasTaskAccess.value = true

  // Project worklog rules logic (matching Vue 2)
  if (
    availableModulesInLicense.value.indexOf(Constants.PROJECT) >= 0 &&
    myAllowedModules.value.indexOf(Constants.PROJECT) >= 0
  ) {
    // Fetch project worklog rules if available (Pinia action)
    if (customRulesMethods.fetchCustomRules) {
      await customRulesMethods.fetchCustomRules(Constants.PROJECT)
    }
  }
  await initTaskModule(Constants.TASK)
}

// Task page reset method (matching Vue 2 pattern)
const taskPageReset = () => {
  if (pageMethods.taskPageReset) {
    pageMethods.taskPageReset()
  }
}

// Lifecycle
onMounted(async () => {
  await checkAccess()
})

onUnmounted(() => {
  // Cleanup logic when component is unmounted (matching Vue 2 beforeRouteLeave)
  setTimeout(() => {
    if (taskPageReset) {
      taskPageReset()
    }
  }, 400)
})
</script>
