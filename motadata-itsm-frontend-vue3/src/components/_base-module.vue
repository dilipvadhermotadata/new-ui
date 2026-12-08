<script>
import axios from 'axios'
import { memoizeAsync } from '@utils/memoize-async'

// Module-scope, not <script setup>-scope: these must survive FlotoModule
// remounts to dedup at all. Keyed by locale so a language switch isn't served stale.
const fetchCustomLocale = memoizeAsync(async (currentLocale) => {
  const response = await axios(`api/public/override/lang/data/${currentLocale}`)
  return Object.keys(response.data || {}).length ? response.data : null
})
// memoizeAsync takes (cacheKey, ...args) — locale serves as both.
const getCustomLocaleData = (locale) => fetchCustomLocale(locale, locale)
const loadedModuleKeys = new Set() // `${locale}:${moduleI18nKey}`
</script>

<script setup>
import { ref, onMounted, useSlots, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { loadModuleTranslations } from '@/i18n'
import emitter from '@utils/emitter'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'FlotoModule',
})

// Props
const props = defineProps({
  layout: { default: 'layout', type: [String, Object] },
})

// Composables
const { locale, mergeLocaleMessage } = useI18n()
const slots = useSlots()
const modulesStore = useModulesStore()

// Reactive data
const localeLoaded = ref(false)
const customLocale = ref(null)

// Methods
const getCustomLocale = async () => {
  const currentLocale = locale.value || 'en'
  try {
    customLocale.value = await getCustomLocaleData(currentLocale)
  } catch (error) {
    customLocale.value = null
  }
  loadLocale()
}

const loadLocale = async () => {
  const currentModule = modulesStore.currentModule

  // If no current module is set, just mark as loaded and return
  if (!currentModule) {
    localeLoaded.value = true
    return
  }

  const currentLocale = locale.value || 'en'
  const moduleI18nKey = currentModule.getTranslationKey()
  const cacheKey = `${currentLocale}:${moduleI18nKey}`

  // Already loaded+merged in a prior mount → render instantly, no network.
  if (loadedModuleKeys.has(cacheKey)) {
    localeLoaded.value = true
    return
  }

  // Get dependent translation keys for current module (Vue 2 feature)
  const dependentModuleI18nKey = currentModule.getDependentTranslationKeys?.() || []
  const isMergeDependentTranslationKeys = currentModule.isMergeDependentTranslationKeys?.()

  try {
    // Single shared fetch/cache (src/i18n.js) for module + dependent keys — every
    // caller (App.vue, login-layout, this component, etc.) routes through the
    // same cache, so the same module+locale is never fetched twice.
    await loadModuleTranslations([moduleI18nKey, ...dependentModuleI18nKey], currentLocale, {
      mainKey: moduleI18nKey,
      merge: isMergeDependentTranslationKeys,
    })

    // Layer tenant-specific label overrides on top of the fetched module messages.
    if (customLocale.value) {
      mergeLocaleMessage(currentLocale, customLocale.value)
    }

    loadedModuleKeys.add(cacheKey)
    localeLoaded.value = true
    window.globallyLocaleLoaded = true
    emitter.emit('app:globallyLocaleLoaded')
  } catch (error) {
    localeLoaded.value = true
  }
}

// Lifecycle
onMounted(() => {
  getCustomLocale()
})

// Watch for changes in current module (after initial load)
// Do NOT reset localeLoaded to false here — that would unmount the slot
// (RouterView + module views), causing every module's onMounted to fire twice
// because setCurrentModule() is called from initXxxModule AFTER the initial mount.
// mergeLocaleMessage adds translations dynamically, so children stay mounted.
watch(
  () => modulesStore.currentModule,
  (newModule, oldModule) => {
    if (newModule && newModule !== oldModule) {
      loadLocale()
    }
  }
)
</script>

<template>
  <slot v-if="localeLoaded" />
  <slot v-else name="loading" />
</template>
