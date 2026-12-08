<template>
  <FlotoThemeComponent portal="support-portal">
    <MLayout class="w-full h-screen overflow-x-hidden flex flex-row">
      <MLayoutContent class="w-full">
        <!-- Only render slot after translations are loaded -->
        <slot v-if="translationsLoaded" />
      </MLayoutContent>
    </MLayout>
  </FlotoThemeComponent>
</template>

<script setup>
import { ref, watch, onBeforeMount } from 'vue'
import { useBrandingStore } from '@state/branding/brandingStore'
import i18n, { loadModuleTranslations } from '@/i18n'
import { constantsLocale } from '@utils/constants-locale'

// Stores
const brandingStore = useBrandingStore()

// State
const translationsLoaded = ref(false)

// Watch for favicon changes
watch(
  () => brandingStore.companyFavicon,
  (newValue) => {
    if (newValue) {
      let link = document.querySelector("link[rel*='icon']")
      if (!link) {
        // Create the link element if it doesn't exist
        link = document.createElement('link')
        document.getElementsByTagName('head')[0].appendChild(link)
      }
      link.type = 'image/x-icon'
      link.rel = 'shortcut icon'
      link.href = newValue
    }
  },
  { immediate: true }
)

// Load auth module translations before rendering
onBeforeMount(async () => {
  // Use current locale from i18n
  const currentLocale = i18n.global.locale.value || 'en'

  // Load module translations (with fallback handling in i18n.js)
  await loadModuleTranslations('auth-module', currentLocale)

  // Additional fallback: If API failed and translations are still not loaded,
  // merge constants locale (matching Vue2 behavior)
  setTimeout(() => {
    if (!window.globallyLocaleLoaded) {
      i18n.global.mergeLocaleMessage(currentLocale, constantsLocale())
    }
  }, 100)

  translationsLoaded.value = true
})
</script>
