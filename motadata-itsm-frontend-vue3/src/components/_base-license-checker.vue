<template>
  <div
    v-if="isTrialExpired || isLicenseExpired"
    class="flex flex-col flex-1 items-center justify-center"
  >
    <h2 class="text-secondary-red">
      {{
        t('license_expired_contact_us', {
          type: isTrialExpired ? t('trial') : tc('license', 1),
        })
      }}
    </h2>
    <h2>
      <a :href="`mailto:${t('dynamic_value', {value: 'sales@motadata.com'})}`">{{ t('dynamic_value', {value: 'sales@motadata.com'}) }}</a>
    </h2>
    <h2>
      <a :href="`tel:${t('sales_phone')}`" class="ltr-value">{{ t('sales_phone') }}</a>
    </h2>
  </div>
  <div v-else class="flex flex-col flex-1" :class="$attrs['support-portal-layout-class']">
    <slot />
  </div>
</template>

<script setup>
/**
 * @migrated 2025-01-28
 * @from /vue2-code/src/components/_base-license-checker.vue
 * @changes
 * - Converted from Options API to Composition API with <script setup>
 * - Migrated from Vuex (LicenseComputed, LicenseMethods) to Pinia (useLicenseStore)
 * - Updated i18n from $t/$tc to t()/tc() (Vue I18n v9 Composition API)
 * - Updated lifecycle hooks: created -> onMounted, beforeDestroy -> onBeforeUnmount
 * - Replaced lodash CloneDeep with JSON-based cloning (JSON.parse/stringify)
 * - Added watchers for isTrialExpired and isLicenseExpired to match Vue 2 behavior
 * @preserved All business logic, polling intervals, and license validation logic
 */

import { ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed, useLicenseMethods } from '@/state/license/helpers'

const { t, tc } = useI18n()

defineOptions({
  name: 'FlotoLicenseChecker',
})

// Get reactive references to computed getters using helper composable
const { license, isTrialExpired, isLicenseExpired } = useLicenseComputed()

// Get license methods using helper composable
const { fetchLicense, updateLicense } = useLicenseMethods()

// Store current interval ID
const currentInterval = ref(null)

// Reset license data (wrapper to match Vue 2 method name)
const resetLicense = (payload) => {
  updateLicense(payload)
}

// Watch isTrialExpired - clear interval when it becomes false (matches Vue 2 behavior)
watch(
  isTrialExpired,
  (newValue) => {
    if (newValue === false) {
      if (currentInterval.value) {
        clearInterval(currentInterval.value)
        currentInterval.value = null
      }
    }
  },
  { immediate: true }
)

// Watch isLicenseExpired - clear interval when it becomes false (matches Vue 2 behavior)
watch(
  isLicenseExpired,
  (newValue) => {
    if (newValue === false) {
      if (currentInterval.value) {
        clearInterval(currentInterval.value)
        currentInterval.value = null
      }
    }
  },
  { immediate: true }
)

// Setup polling when component is mounted
onMounted(async () => {
  await fetchLicense()

  if (!isTrialExpired.value && !isLicenseExpired.value) {
    // Store initial license state using JSON-based cloning (matches Vue 2 behavior)
    const initialLicense = JSON.parse(JSON.stringify(license.value))

    currentInterval.value = setInterval(() => {
      // Compare current store state vs the initial snapshot — no API call inside interval
      if (JSON.stringify(license.value) !== JSON.stringify(initialLicense)) {
        resetLicense(JSON.parse(JSON.stringify(license.value)))
      }
    }, 60000) // Check every 60 seconds
  }
})

// Cleanup interval on component unmount
onBeforeUnmount(() => {
  if (currentInterval.value) {
    clearInterval(currentInterval.value)
    currentInterval.value = null
  }
})
</script>
